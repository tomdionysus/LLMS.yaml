// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// One person's visit: what they opened, what they look at and where they have been.

import { addressOf, addressTyped, webLink } from "./address.ts";
import type { Crawler } from "./crawl.ts";
import type { Graph, Project } from "./graph.ts";
import { readManifest, type Manifest } from "./manifest.ts";
import type { Addresses, Store } from "./ports.ts";
import type { Stage } from "./stage.ts";
import { LOCAL, readView, writeView } from "./view.ts";

const REMEMBERED = 8;

/** A list of texts, as it was kept. Anything else in its place is no list. */
function textsIn(kept: string | undefined): string[] {
  try {
    const list: unknown = JSON.parse(kept ?? "[]");
    return Array.isArray(list) ? list.filter((one) => typeof one === "string") : [];
  } catch {
    return [];
  }
}

export class Visit {
  readonly #graph: Graph;
  readonly #crawler: Crawler;
  readonly #stage: Stage;
  readonly #addresses: Addresses;
  readonly #store: Store;
  /** What the page's address says now. */
  #address = "";
  #opened: string[] = [];
  #focus: string | undefined;
  #trail: string[] = [];
  /** The steps that "back" and "forward" go between, each with the project looked at there. */
  readonly #steps = new Map<number, Project>();
  #step = 0;
  /** The manifests given as files, which "back" may need again, each with its text. */
  readonly #given = new Map<string, { manifest: Manifest; text: string }>();

  constructor(graph: Graph, crawler: Crawler, stage: Stage, addresses: Addresses, store: Store) {
    this.#graph = graph;
    this.#crawler = crawler;
    this.#stage = stage;
    this.#addresses = addresses;
    this.#store = store;
  }

  get focus(): Project | undefined {
    return this.#focus === undefined ? undefined : this.#graph.project(this.#focus);
  }

  /** The projects looked at, the latest last, each once. */
  get trail(): Project[] {
    const projects = this.#trail.map((id) => this.#graph.project(id)).filter((one) => one !== undefined);
    return [...new Set(projects.reverse())].slice(0, REMEMBERED).reverse();
  }

  /** The name of the project that one step back, or one forward, looks at. */
  get back(): string | undefined {
    return this.#nameAt(this.#step - 1);
  }

  get forward(): string | undefined {
    return this.#nameAt(this.#step + 1);
  }

  /** What the person opened, and every project whose manifest was read. */
  get loaded(): Project[] {
    const opened = new Set(this.#opened.map((url) => this.#graph.project(url)));
    return this.#graph.projects().filter((project) => project.state === "read" || opened.has(project));
  }

  /** Opens what a person typed. False if it is not the address of a repository or a manifest. */
  open(typed: string): boolean {
    const address = addressTyped(typed);
    if (!address) return false;
    const name = new URL(address.repository ?? address.manifest).pathname.split("/").filter((part) => part !== "");
    this.#graph.restore(address.manifest);
    this.#given.delete(address.manifest);
    const project = this.#graph.at(address.manifest, (address.repository ? name.at(-1) : name.at(-2)) ?? address.manifest);
    if (!this.#opened.includes(address.manifest)) this.#opened.push(address.manifest);
    this.#tidy();
    this.look(project.id);
    return true;
  }

  /**
   * Takes the text of a manifest from a file. It stands for the project at the address it gives, or
   * else for itself. Gives what is wrong with it, if it cannot be used.
   */
  give(text: string): string | undefined {
    const reading = readManifest(text);
    if (!reading.ok) return reading.problem;
    const { manifest } = reading;
    const id = this.#idOf(manifest);
    this.#graph.restore(id);
    const project = this.#graph.at(id, manifest.name);
    this.#graph.read(project, manifest);
    this.#given.set(project.id, { manifest, text });
    if (!this.#opened.includes(project.id)) this.#opened.push(project.id);
    this.#tidy();
    this.#stage.arrived({ to: project.id });
    if (project === this.focus) this.#crawler.focus([project.id, ...this.#opened]);
    else this.look(project.id);
    this.keep();
    return undefined;
  }

  look(id: string): void {
    const project = this.#graph.project(id);
    if (project === undefined || project === this.focus) return;
    this.#turn(id);
    this.#push();
  }

  /** Takes a project out, with whatever only it named. It stays out until it is opened again. */
  remove(id: string): void {
    if (!this.#graph.project(id)) return;
    this.#graph.remove(id);
    this.#tidy();
    const next = this.focus ?? this.trail.at(-1) ?? this.loaded[0];
    if (this.loaded.length === 0 || !next) return this.clear();
    if (next === this.focus) this.#crawler.focus([next.id, ...this.#opened]);
    else this.#turn(next.id);
    this.#push();
  }

  /** Takes everything out, and forgets what was taken out before. */
  clear(): void {
    if (this.#empty()) this.#push();
  }

  /** Keeps what is loaded for the next visit. A file is kept whole, as it can be read nowhere else. */
  keep(): void {
    const opened = [...new Set([...this.#opened, ...this.loaded.map((project) => project.id)])];
    const view = opened.length === 0 ? "" : this.#written(opened);
    this.#store.write("view", JSON.stringify([this.#address, view]));
    this.#store.write("files", JSON.stringify(opened.flatMap((id) => this.#given.get(id)?.text ?? [])));
  }

  /**
   * Begins where the last visit ended. An address with something else in it, such as a link that
   * somebody sent, comes first. `asked` holds the repositories that a link names in words, as a
   * person would type them. False if one of them is not an address.
   */
  start(hash: string, asked: string[] = [], step = 0): boolean {
    for (const text of textsIn(this.#store.read("files"))) {
      const reading = readManifest(text);
      if (reading.ok) this.#given.set(this.#idOf(reading.manifest), { manifest: reading.manifest, text });
    }
    const opened = asked.flatMap((typed) => addressTyped(typed)?.manifest ?? []);
    if (opened[0] !== undefined) {
      for (const url of opened) this.#given.delete(url);
      this.arrive(writeView({ opened, removed: [], focus: opened[0] }), step);
      this.#addresses.replace(this.#address, step);
      return opened.length === asked.length;
    }
    const [address, view] = textsIn(this.#store.read("view"));
    this.arrive(view !== undefined && (hash === "" || hash === address) ? view : hash, step);
    this.#address = hash;
    return asked.length === 0;
  }

  /** Goes to where the page's address says, as on "back" and "forward". An address with no step is a new one. */
  arrive(hash: string, step?: number): void {
    this.#go(hash);
    this.#reach(step ?? this.#step + 1, step === undefined);
    if (step === undefined) this.#addresses.replace(hash, this.#step);
  }

  #go(hash: string): void {
    this.#address = hash;
    const view = readView(hash);
    if (view.opened.length === 0 && view.focus === undefined) {
      this.#empty();
      return;
    }
    for (const id of this.#graph.removed) this.#graph.restore(id);
    for (const id of view.removed) this.#graph.remove(id);
    for (const url of view.opened) this.#graph.restore(url);
    for (const url of view.opened) {
      const given = this.#given.get(url)?.manifest;
      if (given) {
        const project = this.#graph.at(url, given.name);
        if (project.state !== "read") this.#graph.read(project, given);
        if (!this.#opened.includes(url)) this.#opened.push(url);
      }
      if (given || url.startsWith(LOCAL)) continue;
      const parts = new URL(url).pathname.split("/").filter((part) => part !== "");
      this.#graph.at(url, (url.startsWith("https://raw.githubusercontent.com/") ? parts[1] : parts.at(-2)) ?? url);
      if (!this.#opened.includes(url)) this.#opened.push(url);
    }
    this.#tidy();
    const wanted = [view.focus, ...view.opened].find((id) => id !== undefined && this.#graph.project(id));
    if (wanted !== undefined) this.#turn(wanted);
  }

  #push(): void {
    this.#address = this.#written(this.#opened);
    this.#reach(this.#step + 1, true);
    this.#addresses.push(this.#address, this.#step);
  }

  /** A new step takes the place of all that were ahead. */
  #reach(step: number, fresh: boolean): void {
    this.#step = step;
    if (fresh) for (const one of this.#steps.keys()) if (one >= step) this.#steps.delete(one);
    if (this.focus) this.#steps.set(step, this.focus);
  }

  #nameAt(step: number): string | undefined {
    const project = this.#steps.get(step);
    return project && (this.#graph.project(project.id) ?? project).name;
  }

  #written(opened: string[]): string {
    return writeView({ opened, removed: this.#graph.removed, ...(this.focus === undefined ? {} : { focus: this.focus.id }) });
  }

  #idOf(manifest: Manifest): string {
    return webLink(manifest.manifest) ?? addressOf(manifest.repository ?? "")?.manifest ?? `${LOCAL}${manifest.name}`;
  }

  /** False if there was nothing to take out. */
  #empty(): boolean {
    const full = this.#graph.projects().length > 0;
    this.#graph.clear();
    [this.#opened, this.#trail, this.#focus] = [[], [], undefined];
    this.#stage.refresh();
    this.#crawler.focus([]);
    return full;
  }

  /** Draws the graph again. A project that was read and has lost its way to what was opened counts as opened itself. */
  #tidy(): void {
    this.#opened = this.#opened.filter((url) => this.#graph.project(url));
    this.#graph.relink(this.#opened);
    const reached = new Set(this.#opened.flatMap((url) => [...this.#graph.distances(url, Infinity).keys()]));
    for (const { id } of this.loaded) {
      if (reached.has(id)) continue;
      this.#opened.push(id);
      for (const near of this.#graph.distances(id, Infinity).keys()) reached.add(near);
    }
    this.#stage.refresh();
  }

  #turn(id: string): void {
    this.#focus = id;
    this.#trail.push(id);
    this.#stage.focus(id);
    this.#crawler.focus([id, ...this.#opened]);
  }
}
