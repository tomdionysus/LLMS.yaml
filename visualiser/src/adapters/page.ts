// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The text and controls over the scene. A manifest is a stranger's: all of it is set as text, and
// only an https URL becomes a link.

import { addressTyped, webLink } from "../address.ts";
import type { Block } from "../about.ts";
import { bare, type Graph, type Project } from "../graph.ts";
import { MAXIMUM_BYTES, type Link } from "../manifest.ts";

export interface Wishes {
  open(typed: string): boolean;
  /** Takes the text of a manifest. Gives what is wrong with it, if it cannot be used. */
  give(text: string): string | undefined;
  look(id: string): void;
  detail(id: string): void;
  retry(id: string): void;
  remove(id: string): void;
  clear(): void;
  light(): void;
  overview(): void;
  /** Has the floor give back the panels, or not. */
  reflect(on: boolean): void;
  /** Moves things smoothly, or puts them where they go at once. */
  animate(on: boolean): void;
  /** Hangs the panels closer or farther apart: from -1, the closest, to 1. */
  spread(amount: number): void;
  closed(): void;
  /** A link to this page that opens the project with this manifest, if a link can. */
  link(manifest: string | undefined): string | undefined;
  /** Puts a text in the clipboard. False if the browser does not allow it. */
  copy(text: string): Promise<boolean>;
  back(): void;
  forward(): void;
}

/** The most of a README that is shown. The rest is at the repository. */
const README = 250;
/** Milliseconds for which the page says that a link was copied. */
const SAID = 2500;

const STATES: Record<Project["state"], string> = {
  named: "It has not been read.", reading: "It is being read.", read: "", absent: "No LLMS.yaml was found for it.",
  invalid: "Its LLMS.yaml is not valid.", failed: "Its LLMS.yaml could not be read.",
};

/** An address as a person would say it. */
const siteName = (url: string): string => {
  const { hostname, pathname } = new URL(url);
  const path = pathname.replace(/\/$/, "");
  return hostname.replace(/^www\./, "") + (path.length <= 40 ? path : "");
};

export class Page {
  readonly #document: Document;
  readonly #graph: Graph;
  readonly #wishes: Wishes;
  /** The project whose detail was last shown. */
  #shown: string | undefined;
  /** The project in view, which the button beside "Open" shares when nothing is typed. */
  #focus: Project | undefined;
  #saying: ReturnType<typeof setTimeout> | undefined;

  constructor(document: Document, graph: Graph, wishes: Wishes) {
    this.#document = document;
    this.#graph = graph;
    this.#wishes = wishes;
    const typed = this.#find<HTMLInputElement>("typed");
    this.#find("open").addEventListener("submit", (event) => {
      event.preventDefault();
      const opened = wishes.open(typed.value);
      if (opened) this.#refuse("");
      else this.misread();
      if (opened) typed.value = "";
      if (opened) typed.blur();
      this.#offer();
    });
    typed.addEventListener("input", () => this.#offer());
    this.#find("share").addEventListener("click", () => {
      const { name, link } = this.#offered();
      if (link === undefined) this.misread();
      else void this.#copy(name, link);
    });
    this.#find("light").addEventListener("click", () => wishes.light());
    this.#find("overview").addEventListener("click", () => wishes.overview());
    const distance = this.#find<HTMLInputElement>("distance");
    distance.addEventListener("input", () => wishes.spread(distance.valueAsNumber / 100));
    const reflections = this.#find<HTMLInputElement>("reflections");
    reflections.addEventListener("change", () => wishes.reflect(reflections.checked));
    const animations = this.#find<HTMLInputElement>("animations");
    animations.addEventListener("change", () => wishes.animate(animations.checked));
    this.#find("close").addEventListener("click", () => {
      this.close();
      wishes.closed();
    });
    this.#find("back").addEventListener("click", () => wishes.back());
    this.#find("forward").addEventListener("click", () => wishes.forward());
    this.#receive();
    this.#find("clear").addEventListener("click", () => {
      this.#refuse("");
      wishes.clear();
    });
  }

  get detailed(): boolean {
    return !this.#find("detail").hidden;
  }

  /** What was typed, or a link asked for, is not the address of a project. */
  misread(): void {
    this.#refuse("Give a GitHub or Bitbucket repository, or the https URL of an LLMS.yaml.");
  }

  night(on: boolean): void {
    this.#document.documentElement.dataset["light"] = on ? "night" : "day";
    this.#find("light").textContent = on ? "Day" : "Night";
  }

  moving(on: boolean): void {
    this.#document.documentElement.dataset["motion"] = on ? "on" : "off";
    this.#find<HTMLInputElement>("animations").checked = on;
  }

  /** Puts the slider at a place from -1 to 1. */
  apart(amount: number): void {
    this.#find<HTMLInputElement>("distance").valueAsNumber = amount * 100;
  }

  reflecting(on: boolean): void {
    this.#find<HTMLInputElement>("reflections").checked = on;
  }

  /** What is under the mouse can be pressed. */
  pointing(on: boolean): void {
    this.#document.body.classList.toggle("pointing", on);
  }

  tell(out: number): void {
    const projects = this.#graph.projects();
    const read = projects.filter((project) => project.state === "read").length;
    const words = projects.length === 0 ? "" : `${projects.length} ${projects.length === 1 ? "project" : "projects"}, ${read} read`;
    this.#set("told", out === 0 ? words : `${words}, ${out} ${out === 1 ? "agent" : "agents"} out`);
    this.#find("welcome").hidden = projects.length > 0;
    this.#find("overview").hidden = projects.length < 2;
    this.#find("apart").hidden = projects.length < 2;
    this.#find("floor").hidden = projects.length === 0;
    this.#find("motion").hidden = projects.length === 0;
  }

  /** The projects that are loaded, each with a way to take it out. */
  list(projects: Project[], focus: Project | undefined): void {
    this.#focus = focus;
    this.#offer();
    const list = this.#find("loaded");
    const held = [...list.querySelectorAll("button")].findIndex((one) => one === this.#document.activeElement);
    list.hidden = projects.length === 0;
    this.#set("count", `Loaded (${projects.length})`);
    this.#find("clear").hidden = projects.length < 2;
    this.#find("projects").replaceChildren(...projects.map((project) => {
      const item = this.#make("li");
      const name = this.#press(project.name, () => this.#wishes.look(project.id));
      if (project === focus) name.setAttribute("aria-current", "true");
      const remove = this.#press("Remove", () => this.#wishes.remove(project.id));
      remove.setAttribute("aria-label", `Remove ${project.name}`);
      item.append(name, remove);
      return item;
    }));
    // The buttons are new, so whoever came here by the keyboard is put back where they were.
    const buttons = [...list.querySelectorAll("button")].filter((one) => !one.hidden);
    if (held >= 0) buttons[Math.min(held, buttons.length - 1)]?.focus();
  }

  trail(projects: Project[], focus: Project | undefined): void {
    this.#find("trail").replaceChildren(...projects.map((project) => {
      const step = this.#press(project.name, () => this.#wishes.look(project.id));
      if (project === focus) step.setAttribute("aria-current", "true");
      return step;
    }));
  }

  /** Where "back" and "forward" lead, if anywhere. */
  steps(back: string | undefined, forward: string | undefined): void {
    this.#find("steps").hidden = back === undefined && forward === undefined;
    for (const [id, name, words] of [["back", back, "Back to"], ["forward", forward, "Forward to"]] as const) {
      const button = this.#find<HTMLButtonElement>(id);
      button.disabled = name === undefined;
      button.title = name === undefined ? "" : `${words} ${name}`;
    }
  }

  close(): void {
    this.#find("detail").hidden = true;
  }

  detail(project: Project): void {
    const manifest = project.manifest;
    const about = this.#graph.about(project);
    const none = bare(project);
    const site = this.#graph.site(project);
    const blocked = project.blocked && project.state !== "read";
    const parts: (HTMLElement | undefined)[] = [
      none ? this.#text("p", "No LLMS.yaml", "kind bare") : this.#text("p", [manifest?.kind, manifest?.status, manifest?.version].filter((one) => one !== undefined).join(" / "), "kind"),
      this.#title(project),
      this.#anchor(`Go to ${site === undefined ? "" : siteName(site)}`, site, "site") ?? this.#text("p", "No address is given for it.", "note"),
      blocked ? this.#text("p", "BLOCKED", "blocked") : undefined,
      blocked ? this.#text("p", "Its site does not let other pages read it.", "note") : undefined,
      about?.picture === undefined ? undefined : this.#picture(about.picture),
      this.#text("p", manifest?.description ?? (about?.words || (none ? STATES.absent : STATES[project.state])), "lead"),
      about?.words ? this.#text("p", `From ${about.source}`, "note") : undefined,
      manifest ? this.#text("p", manifest.purpose) : this.#text("p", project.problem === undefined || none || blocked ? undefined : project.problem),
      manifest?.checked === undefined || manifest.checked === manifest.version ? undefined : this.#text("p", `Last checked against ${manifest.checked}`, "note"),
      project.state === "failed" ? this.#press("Try again", () => this.#wishes.retry(project.id)) : undefined,
    ];
    const links = ([
      [none && project.address === undefined ? "Page" : "Repository", manifest?.repository ?? project.home],
      ["LLMS.yaml", project.state === "read" ? project.address : undefined],
    ] as const).filter(([, url]) => url !== site);
    const row = this.#make("p", "links");
    row.append(...links.flatMap(([name, url]) => this.#anchor(name, url) ?? []));
    parts.push(row.childElementCount > 0 ? row : undefined);

    const edges = this.#graph.edges();
    const entry = (id: string, links: Link[]): HTMLElement => {
      const item = this.#make("li");
      const other = this.#graph.project(id);
      if (other) item.append(this.#press(other.name, () => this.#wishes.detail(other.id)), this.#share(other) ?? "");
      const version = links.find((link) => link.version !== undefined)?.version;
      item.append(this.#text("span", [...new Set(links.flatMap((link) => [link.kind === "stack" ? "same stack" : link.relationship ?? ""]))].filter(Boolean).concat(version ?? []).join(", "), "note") ?? "");
      for (const words of new Set(links.map((link) => link.description))) item.append(this.#text("p", words) ?? "");
      const uses = [...new Set(links.flatMap((link) => link.uses))];
      item.append(this.#text("p", uses.length > 0 ? `Uses ${uses.join(", ")}` : undefined, "note") ?? "");
      return item;
    };
    parts.push(
      this.#section("Links to", edges.filter((edge) => edge.from === project.id).map((edge) => entry(edge.to, edge.links))),
      this.#section("Linked from", edges.filter((edge) => edge.to === project.id).map((edge) => entry(edge.from, edge.links))),
      this.#section("Interfaces", (manifest?.interfaces ?? []).map((one) => {
        const item = this.#make("li");
        item.append(this.#text("strong", one.name) ?? "", this.#text("span", [one.kind, one.direction].filter((word) => word !== undefined).join(", "), "note") ?? "", this.#text("p", one.description) ?? "");
        return item;
      })),
      this.#section("Standards", (manifest?.standards ?? []).map((one) => {
        const item = this.#make("li");
        const name = one.identifier === undefined || one.name.includes(one.identifier) ? one.name : `${one.identifier}, ${one.name}`;
        item.append(this.#anchor(name, one.url) ?? this.#text("strong", name) ?? "", this.#text("span", one.relationship, "note") ?? "");
        return item;
      })),
    );
    if (about && about.blocks.length > 0) parts.push(this.#text("h3", about.source), ...this.#readme(about.blocks));
    const body = this.#find("body");
    body.replaceChildren(...parts.filter((part) => part !== undefined));
    if (this.#shown !== project.id || !this.detailed) body.scrollTop = 0;
    this.#shown = project.id;
    this.#find("detail").hidden = false;
  }

  #title(project: Project): HTMLElement {
    const title = this.#make("div", "title");
    title.append(this.#text("h2", project.name) ?? "", this.#share(project) ?? "");
    return title;
  }

  /** A button that copies a link to a project. None for a project that a link cannot open. */
  #share(project: Project): HTMLElement | undefined {
    const link = this.#wishes.link(project.address);
    if (link === undefined) return undefined;
    const button = this.#press("", () => void this.#copy(project.name, link));
    button.className = "share";
    this.#label(button, project.name);
    return button;
  }

  #label(button: HTMLElement, name: string): void {
    button.title = `Copy a link to ${name}`;
    button.setAttribute("aria-label", button.title);
  }

  /** What the button beside "Open" shares: what is typed, or else the project in view. */
  #offered(): { name: string; link: string | undefined } {
    const typed = this.#find<HTMLInputElement>("typed").value.trim();
    return typed === "" ? { name: this.#focus?.name ?? "", link: this.#wishes.link(this.#focus?.address) }
      : { name: typed, link: this.#wishes.link(addressTyped(typed)?.manifest) };
  }

  #offer(): void {
    const { name, link } = this.#offered();
    const button = this.#find("share");
    button.hidden = link === undefined;
    this.#label(button, name);
  }

  async #copy(name: string, link: string): Promise<void> {
    const copied = await this.#wishes.copy(link);
    this.#refuse("");
    this.#set("said", copied ? `Copied a link to ${name}` : `The browser did not let this page copy. The link is ${link}`);
    clearTimeout(this.#saying);
    this.#saying = setTimeout(() => this.#set("said", ""), copied ? SAID : 10 * SAID);
  }

  #picture(source: string): HTMLElement {
    const picture = this.#document.createElement("img");
    picture.src = source;
    picture.alt = "";
    return picture;
  }

  /** A README as text: its links and pictures are at the repository. */
  #readme(blocks: Block[]): HTMLElement[] {
    const tags = { heading: "h4", text: "p", item: "p", code: "pre" } as const;
    const shown = blocks.slice(0, README).flatMap(({ kind, text }) => this.#text(tags[kind], text, `readme ${kind}`) ?? []);
    const more = blocks.length > README ? this.#text("p", "The rest is at its repository.", "note") : undefined;
    return more ? [...shown, more] : shown;
  }

  /** Files may be dropped anywhere on the page. They are read here and go nowhere. */
  #receive(): void {
    const files = (event: DragEvent): boolean => event.dataTransfer?.types.includes("Files") ?? false;
    const over = (on: boolean): void => void this.#document.body.classList.toggle("dropping", on);
    this.#document.addEventListener("dragover", (event) => {
      if (!files(event)) return;
      event.preventDefault();
      event.dataTransfer!.dropEffect = "copy";
      over(true);
    });
    this.#document.addEventListener("dragleave", (event) => { if (event.relatedTarget === null) over(false); });
    this.#document.addEventListener("drop", (event) => {
      if (!files(event)) return;
      event.preventDefault();
      over(false);
      void this.#take([...event.dataTransfer!.files]);
    });
  }

  async #take(files: File[]): Promise<void> {
    const problems: string[] = [];
    for (const file of files) {
      const text = file.size > MAXIMUM_BYTES ? undefined : await file.text().catch(() => null);
      const problem = text === undefined ? "It is larger than 1 MB." : text === null ? "It could not be read." : this.#wishes.give(text);
      if (problem !== undefined) problems.push(`${file.name}: ${problem}`);
    }
    this.#refuse(problems.join("\n"));
  }

  #refuse(words: string): void {
    this.#set("refused", words);
    this.#find("refused").hidden = words === "";
  }

  #section(title: string, items: HTMLElement[]): HTMLElement | undefined {
    if (items.length === 0) return undefined;
    const section = this.#make("section");
    const list = this.#make("ul");
    list.append(...items);
    section.append(this.#text("h3", `${title} (${items.length})`) ?? "", list);
    return section;
  }

  #anchor(name: string, url: string | undefined, kind = ""): HTMLElement | undefined {
    const href = webLink(url);
    if (href === undefined) return undefined;
    const anchor = this.#document.createElement("a");
    anchor.textContent = name;
    anchor.className = kind;
    anchor.href = href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
  }

  #press(name: string, act: () => void): HTMLElement {
    const button = this.#document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.addEventListener("click", act);
    return button;
  }

  #text(tag: string, text: string | undefined, kind?: string): HTMLElement | undefined {
    if (text === undefined || text === "") return undefined;
    const element = this.#make(tag, kind);
    element.textContent = text;
    return element;
  }

  #make(tag: string, kind?: string): HTMLElement {
    const element = this.#document.createElement(tag);
    if (kind !== undefined) element.className = kind;
    return element;
  }

  #set(id: string, text: string): void {
    const element = this.#find(id);
    if (element.textContent !== text) element.textContent = text;
  }

  #find<Kind extends HTMLElement = HTMLElement>(id: string): Kind {
    const element = this.#document.getElementById(id);
    if (!element) throw new Error(`The page has no "${id}".`);
    return element as Kind;
  }
}
