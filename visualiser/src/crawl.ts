// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Reads the manifests around the project a person is looking at, nearest first. Of a project that has
// none, it brings back what else can be found.

import type { Graph, Project } from "./graph.ts";
import { readDescription, readPage, readReadme, type About, type Found } from "./about.ts";
import { askAbout, webLink } from "./address.ts";
import { MAXIMUM_BYTES, readManifest, type Reading } from "./manifest.ts";
import type { Fetcher } from "./ports.ts";

/** One fetch, from the project that named another to the one it names. A page shows it as an agent. */
export interface Errand {
  from?: string;
  to: string;
}

export interface Witness {
  departed(errand: Errand): void;
  /** The answer is here. It is used once the witness is ready to show it. */
  returning(errand: Errand): Promise<void>;
  arrived(errand: Errand): void;
}

export interface Limits {
  /** The most errands at once. */
  parallel: number;
  /** The most links from the focus that an errand goes to. */
  reach: number;
}

type Outcome = Reading | { ok: false; state: "absent" | "failed"; problem: string; blocked?: boolean };

export class Crawler {
  readonly #fetcher: Fetcher;
  readonly #graph: Graph;
  readonly #witness: Witness;
  readonly #limits: Limits;
  #around: string[] = [];
  #running = 0;

  constructor(fetcher: Fetcher, graph: Graph, witness: Witness, limits: Limits) {
    this.#fetcher = fetcher;
    this.#graph = graph;
    this.#witness = witness;
    this.#limits = limits;
  }

  /** Reads around these projects from now on, the first first. Errands already out come home. */
  focus(ids: string[]): void {
    this.#around = ids;
    this.#send();
  }

  /** Tries a project again whose manifest could not be fetched. */
  retry(project: Project): void {
    if (project.state !== "failed") return;
    project.state = "named";
    delete project.problem;
    delete project.blocked;
    this.#send();
  }

  #send(): void {
    for (const id of this.#around.flatMap((one) => [...this.#graph.distances(one, this.#limits.reach).keys()])) {
      if (this.#running >= this.#limits.parallel) return;
      const project = this.#graph.project(id);
      if (project?.state === "named" && (project.address ?? project.home) !== undefined) void this.#run(project, project.address);
    }
  }

  async #run(project: Project, address: string | undefined): Promise<void> {
    const from = this.#graph.edges().find((edge) => edge.to === project.id)?.from;
    const errand: Errand = { ...(from === undefined ? {} : { from }), to: project.id };
    project.state = "reading";
    this.#running += 1;
    this.#witness.departed(errand);
    const outcome: Outcome = address === undefined ? { ok: false, state: "absent", problem: "It has no manifest." } : await this.#read(address);
    const about = "state" in outcome && outcome.state === "absent" ? await this.#ask(project) : undefined;
    await this.#witness.returning(errand);
    if (this.#graph.project(project.id) !== project || project.state !== "reading") {
      // It was taken out or given as a file while the errand ran, so the answer is not wanted.
    } else if (outcome.ok) {
      this.#graph.read(project, outcome.manifest);
      if (address !== undefined) await this.#follow(project, address, outcome.manifest.manifest);
    } else {
      project.state = "state" in outcome ? outcome.state : "invalid";
      project.problem = outcome.problem;
      if (about === "blocked" || ("blocked" in outcome && outcome.blocked)) project.blocked = true;
      else if (about) project.about = about;
    }
    this.#running -= 1;
    this.#witness.arrived(errand);
    this.#send();
  }

  /** A manifest that gives another URL as its own has moved only if the manifest there agrees. */
  async #follow(project: Project, address: string, stated: string | undefined): Promise<void> {
    const url = webLink(stated);
    if (url === undefined || url === address) return;
    const there = await this.#read(url);
    if (!there.ok || there.manifest.manifest !== url) return;
    if (this.#graph.project(project.id) !== project || this.#graph.removed.includes(url)) return;
    const other = this.#graph.at(url, there.manifest.name);
    if (other.state !== "read") this.#graph.read(other, there.manifest);
    this.#graph.move(project, other);
  }

  /** Looks for what else is said of a project: in its README, then at its repository's host, or on its page. */
  async #ask({ address, home, name }: Project): Promise<About | "blocked" | undefined> {
    const places: [string, string | undefined, (text: string, url: string) => Found][] = [
      ["README.md", address?.endsWith("/LLMS.yaml") ? address.replace(/LLMS\.yaml$/, "README.md") : undefined, (text, url) => readReadme(text, url, name)],
      ["its repository", askAbout(home), readDescription],
      ["its page", address === undefined ? home : undefined, readPage],
    ];
    for (const [source, url, read] of places) {
      if (url === undefined) continue;
      const fetched = await this.#fetcher.get(url, MAXIMUM_BYTES);
      if (fetched.kind === "blocked" && url === home) return "blocked";
      if (fetched.kind !== "text") continue;
      const { words, blocks, picture: link } = read(fetched.text, url);
      if (words === "" && blocks.length === 0 && link === undefined) continue;
      const picture = link === undefined ? undefined : await this.#fetcher.picture(link, MAXIMUM_BYTES);
      return { source, words, blocks, ...(picture === undefined ? {} : { picture }) };
    }
    return undefined;
  }

  async #read(address: string): Promise<Outcome> {
    const fetched = await this.#fetcher.get(address, MAXIMUM_BYTES);
    switch (fetched.kind) {
      case "text": return readManifest(fetched.text);
      case "absent": return { ok: false, state: "absent", problem: "It has no manifest." };
      case "blocked": return { ok: false, state: "failed", problem: "Its site does not let other pages read it.", blocked: true };
      case "too-large": return { ok: false, problem: "It is larger than 1 MB." };
      case "failed": return { ok: false, state: "failed", problem: fetched.reason };
    }
  }
}
