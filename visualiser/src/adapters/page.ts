// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The text and controls over the scene. A manifest is a stranger's: all of it is set as text, and
// only an https URL becomes a link.

import { webLink } from "../address.ts";
import type { Graph, Project } from "../graph.ts";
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
  closed(): void;
}

const STATES: Record<Project["state"], string> = {
  named: "It has not been read.", reading: "It is being read.", read: "", absent: "It has no LLMS.yaml at its repository's root.",
  invalid: "Its LLMS.yaml is not valid.", failed: "Its LLMS.yaml could not be read.",
};

export class Page {
  readonly #document: Document;
  readonly #graph: Graph;
  readonly #wishes: Wishes;

  constructor(document: Document, graph: Graph, wishes: Wishes) {
    this.#document = document;
    this.#graph = graph;
    this.#wishes = wishes;
    const typed = this.#find<HTMLInputElement>("typed");
    this.#find("open").addEventListener("submit", (event) => {
      event.preventDefault();
      const opened = wishes.open(typed.value);
      this.#refuse(opened ? "" : "Give a GitHub or Bitbucket repository, or the https URL of an LLMS.yaml.");
      if (opened) typed.value = "";
      if (opened) typed.blur();
    });
    this.#find("light").addEventListener("click", () => wishes.light());
    this.#find("overview").addEventListener("click", () => wishes.overview());
    this.#find("close").addEventListener("click", () => {
      this.close();
      wishes.closed();
    });
    this.#receive();
    this.#find("clear").addEventListener("click", () => {
      this.#refuse("");
      wishes.clear();
    });
  }

  get detailed(): boolean {
    return !this.#find("detail").hidden;
  }

  night(on: boolean): void {
    this.#document.documentElement.dataset["light"] = on ? "night" : "day";
    this.#find("light").textContent = on ? "Day" : "Night";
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
  }

  /** The projects that are loaded, each with a way to take it out. */
  list(projects: Project[], focus: Project | undefined): void {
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

  close(): void {
    this.#find("detail").hidden = true;
  }

  detail(project: Project): void {
    const manifest = project.manifest;
    const parts: (HTMLElement | undefined)[] = [
      this.#text("p", [manifest?.kind, manifest?.status].filter((one) => one !== undefined).join(" / "), "kind"),
      this.#text("h2", project.name),
      this.#text("p", manifest?.description ?? STATES[project.state], "lead"),
      manifest ? this.#text("p", manifest.purpose) : this.#text("p", project.problem === undefined || project.state === "absent" ? undefined : project.problem),
      project.state === "failed" ? this.#press("Try again", () => this.#wishes.retry(project.id)) : undefined,
    ];
    const links = [["Repository", manifest?.repository], ["Homepage", manifest?.homepage], ["LLMS.yaml", project.state === "read" ? project.address : undefined]] as const;
    const row = this.#make("p", "links");
    row.append(...links.flatMap(([name, url]) => this.#anchor(name, url) ?? []));
    parts.push(row.childElementCount > 0 ? row : undefined);

    const edges = this.#graph.edges();
    const entry = (id: string, links: Link[]): HTMLElement => {
      const item = this.#make("li");
      const other = this.#graph.project(id);
      if (other) item.append(this.#press(other.name, () => this.#wishes.detail(other.id)));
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
    const body = this.#find("body");
    body.replaceChildren(...parts.filter((part) => part !== undefined));
    body.scrollTop = 0;
    this.#find("detail").hidden = false;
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

  #anchor(name: string, url: string | undefined): HTMLElement | undefined {
    const href = webLink(url);
    if (href === undefined) return undefined;
    const anchor = this.#document.createElement("a");
    anchor.textContent = name;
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
