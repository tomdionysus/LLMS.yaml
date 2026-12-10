// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// One person's visit: what they opened, what they look at and where they have been.

import { addressTyped } from "./address.ts";
import type { Crawler } from "./crawl.ts";
import type { Graph, Project } from "./graph.ts";
import type { Addresses } from "./ports.ts";
import type { Stage } from "./stage.ts";
import { readView, writeView } from "./view.ts";

const REMEMBERED = 8;

export class Visit {
  readonly #graph: Graph;
  readonly #crawler: Crawler;
  readonly #stage: Stage;
  readonly #addresses: Addresses;
  #opened: string[] = [];
  #focus: string | undefined;
  #trail: string[] = [];

  constructor(graph: Graph, crawler: Crawler, stage: Stage, addresses: Addresses) {
    this.#graph = graph;
    this.#crawler = crawler;
    this.#stage = stage;
    this.#addresses = addresses;
  }

  get focus(): Project | undefined {
    return this.#focus === undefined ? undefined : this.#graph.project(this.#focus);
  }

  /** The projects looked at, the latest last, each once. */
  get trail(): Project[] {
    const projects = this.#trail.map((id) => this.#graph.project(id)).filter((one) => one !== undefined);
    return [...new Set(projects.reverse())].slice(0, REMEMBERED).reverse();
  }

  /** Opens what a person typed. False if it is not the address of a repository or a manifest. */
  open(typed: string): boolean {
    const address = addressTyped(typed);
    if (!address) return false;
    const name = new URL(address.repository ?? address.manifest).pathname.split("/").filter((part) => part !== "");
    const project = this.#graph.at(address.manifest, (address.repository ? name.at(-1) : name.at(-2)) ?? address.manifest);
    if (!this.#opened.includes(address.manifest)) this.#opened.push(address.manifest);
    this.#stage.refresh();
    this.look(project.id);
    return true;
  }

  look(id: string): void {
    if (this.focus !== undefined && this.focus === this.#graph.project(id)) return;
    this.#turn(id);
    this.#addresses.push(writeView({ opened: this.#opened, focus: id }));
  }

  /** Goes to where the page's address says, as it does at the start and on the browser's own "back". */
  arrive(hash: string): void {
    const view = readView(hash);
    for (const url of view.opened) {
      const parts = new URL(url).pathname.split("/").filter((part) => part !== "");
      this.#graph.at(url, (url.startsWith("https://raw.githubusercontent.com/") ? parts[1] : parts.at(-2)) ?? url);
      if (!this.#opened.includes(url)) this.#opened.push(url);
    }
    this.#stage.refresh();
    const wanted = [view.focus, ...view.opened].find((id) => id !== undefined && this.#graph.project(id));
    if (wanted !== undefined) this.#turn(wanted);
  }

  #turn(id: string): void {
    this.#focus = id;
    this.#trail.push(id);
    this.#stage.focus(id);
    this.#crawler.focus([id, ...this.#opened]);
  }
}
