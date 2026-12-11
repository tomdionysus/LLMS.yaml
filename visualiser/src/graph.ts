// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The projects and the links between them, as the manifests read so far state them.

import type { About } from "./about.ts";
import { addressOf, repositoryOf, webLink } from "./address.ts";
import type { Link, Manifest } from "./manifest.ts";

export type State = "named" | "reading" | "read" | "absent" | "invalid" | "failed";

export interface Project {
  /** The URL of its manifest; otherwise its own URL; otherwise its name within the project that names it. */
  id: string;
  name: string;
  state: State;
  address?: string;
  /** Its repository, or else its page. */
  home?: string;
  manifest?: Manifest;
  /** What was found of it elsewhere, as it has no manifest. */
  about?: About;
  problem?: string;
  /** Its site answers, and does not let a page read it. */
  blocked?: boolean;
}

/** Whether a project is known to have no manifest. */
export const bare = (project: Project): boolean =>
  project.state === "absent" || (project.address === undefined && project.state !== "read");

/** The URL of the manifest that an entry leads to, and failing that the entry's own web address. */
function whereabouts(link: Link): { address: string | undefined; page: string | undefined } {
  return {
    address: webLink(link.manifest) ?? addressOf(link.repository ?? "")?.manifest ?? addressOf(link.url ?? "")?.manifest,
    page: webLink(link.repository) ?? webLink(link.url),
  };
}

/** All that one project says of another. */
export interface Edge {
  from: string;
  to: string;
  links: Link[];
}

export class Graph {
  readonly #projects = new Map<string, Project>();
  readonly #edges = new Map<string, Map<string, Edge>>();
  readonly #moved = new Map<string, string>();
  /** What the person took out. It stays out, whatever names it, until it is let back in. */
  readonly #removed = new Set<string>();

  projects(): Project[] {
    return [...this.#projects.values()];
  }

  edges(): Edge[] {
    return [...this.#edges.values()].flatMap((targets) => [...targets.values()]);
  }

  project(id: string): Project | undefined {
    return this.#projects.get(this.#now(id));
  }

  get removed(): string[] {
    return [...this.#removed];
  }

  remove(id: string): void {
    this.#removed.add(this.#now(id));
    this.#projects.delete(this.#now(id));
  }

  restore(id: string): void {
    this.#removed.delete(this.#now(id));
  }

  clear(): void {
    for (const part of [this.#projects, this.#edges, this.#removed]) part.clear();
  }

  /** Draws the links again from the manifests that are left, and drops what none of them names, but for `kept`. */
  relink(kept: string[]): void {
    this.#edges.clear();
    for (const project of this.projects()) this.#link(project);
    const wanted = new Set([...kept.map((id) => this.#now(id)), ...this.edges().map((edge) => edge.to)]);
    for (const { id, state } of this.projects()) if (state !== "read" && !wanted.has(id)) this.#projects.delete(id);
  }

  /** What is known of a project with no manifest: its own words, or else those of a project that names it. */
  about(project: Project): About | undefined {
    if (!bare(project) || project.about?.words) return project.about;
    for (const edge of this.edges()) {
      const words = edge.to === project.id ? edge.links.find((link) => link.description)?.description : undefined;
      if (words) return { blocks: [], ...project.about, words, source: `${this.project(edge.from)?.name ?? "another"}'s LLMS.yaml` };
    }
    return project.about;
  }

  /** Where a person can go to see a project: its own site before its repository, and its manifest if there is no other. */
  site(project: Project): string | undefined {
    const links = this.edges().filter((edge) => edge.to === project.id).flatMap((edge) => edge.links);
    const { manifest } = project;
    return [manifest?.homepage, ...links.map((link) => link.url), manifest?.repository, project.home, ...links.map((link) => link.repository), project.address]
      .map(webLink).find((url) => url !== undefined);
  }

  /** Adds the project whose manifest is at this URL, or finds it. */
  at(address: string, name: string): Project {
    return this.#add(address, name, address, repositoryOf(address));
  }

  /** Records a manifest that has been read, and everything it names. */
  read(project: Project, manifest: Manifest): void {
    project.manifest = manifest;
    project.name = manifest.name;
    project.state = "read";
    this.#link(project);
  }

  /**
   * The project at `from` is the one at `to`: its manifest moved there. The caller has
   * confirmed that the manifest at `to` says so too.
   */
  move(from: Project, to: Project): void {
    if (from === to) return;
    const edges = this.edges().filter((edge) => edge.from === from.id || edge.to === from.id);
    for (const edge of edges) {
      this.#edges.get(edge.from)?.delete(edge.to);
      const ends = [edge.from, edge.to].map((id) => (id === from.id ? to.id : id)) as [string, string];
      if (ends[0] !== ends[1]) this.#join(ends[0], ends[1], edge.links);
    }
    this.#projects.delete(from.id);
    for (const [old, now] of this.#moved) if (now === from.id) this.#moved.set(old, to.id);
    this.#moved.set(from.id, to.id);
  }

  /** How many links each project is from this one, in either direction, up to `reach`. Nearest first. */
  distances(start: string, reach: number): Map<string, number> {
    const first = this.project(start);
    const found = new Map<string, number>(first ? [[first.id, 0]] : []);
    const beside = new Map<string, string[]>();
    for (const { from, to } of this.edges()) {
      beside.set(from, [...(beside.get(from) ?? []), to]);
      beside.set(to, [...(beside.get(to) ?? []), from]);
    }
    for (const [id, distance] of found) {
      if (distance === reach) continue;
      for (const next of beside.get(id) ?? []) if (!found.has(next)) found.set(next, distance + 1);
    }
    return found;
  }

  #now(id: string): string {
    return this.#moved.get(id) ?? id;
  }

  #link(project: Project): void {
    for (const link of project.manifest?.links ?? []) {
      const other = this.#named(project, link);
      if (other && other !== project) this.#join(project.id, other.id, [link]);
    }
  }

  /** An entry with no address of its own is the project that another entry of the manifest gives that name to. */
  #named(by: Project, link: Link): Project | undefined {
    const entries = [link, ...(by.manifest?.links ?? []).filter((other) => other.name === link.name)].map(whereabouts);
    const { address, page } = entries.find((one) => one.address ?? one.page) ?? whereabouts(link);
    const id = address ?? page ?? `${by.id}#${link.name}`;
    return this.#removed.has(this.#now(id)) ? undefined : this.#add(id, link.name, address, (address && repositoryOf(address)) ?? page);
  }

  #add(given: string, name: string, address: string | undefined, home: string | undefined): Project {
    const id = this.#now(given);
    const known = this.#projects.get(id);
    if (known) return known;
    const project: Project = {
      id, name, state: "named", ...(address === undefined ? {} : { address: this.#now(address) }), ...(home === undefined ? {} : { home }),
    };
    this.#projects.set(id, project);
    return project;
  }

  #join(from: string, to: string, links: Link[]): void {
    const targets = this.#edges.get(from) ?? new Map<string, Edge>();
    this.#edges.set(from, targets);
    const edge = targets.get(to);
    if (edge) edge.links.push(...links);
    else targets.set(to, { from, to, links: [...links] });
  }
}
