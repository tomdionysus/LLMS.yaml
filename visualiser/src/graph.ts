// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The projects and the links between them, as the manifests read so far state them.

import { addressOf, webLink } from "./address.ts";
import type { Link, Manifest } from "./manifest.ts";

export type State = "named" | "reading" | "read" | "absent" | "invalid" | "failed";

export interface Project {
  /** The URL of its manifest; otherwise its own URL; otherwise its name within the project that names it. */
  id: string;
  name: string;
  state: State;
  address?: string;
  manifest?: Manifest;
  problem?: string;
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

  projects(): Project[] {
    return [...this.#projects.values()];
  }

  edges(): Edge[] {
    return [...this.#edges.values()].flatMap((targets) => [...targets.values()]);
  }

  project(id: string): Project | undefined {
    return this.#projects.get(this.#moved.get(id) ?? id);
  }

  /** Adds the project whose manifest is at this URL, or finds it. */
  at(address: string, name: string): Project {
    return this.#add(address, name, address);
  }

  /** Records a manifest that has been read, and everything it names. */
  read(project: Project, manifest: Manifest): void {
    project.manifest = manifest;
    project.name = manifest.name;
    project.state = "read";
    for (const link of manifest.links) {
      const other = this.#named(project, link);
      if (other !== project) this.#join(project.id, other.id, [link]);
    }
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

  #named(by: Project, link: Link): Project {
    const address = webLink(link.manifest) ?? addressOf(link.repository ?? "")?.manifest ?? addressOf(link.url ?? "")?.manifest;
    const id = address ?? webLink(link.repository) ?? webLink(link.url) ?? `${by.id}#${link.name}`;
    return this.#add(id, link.name, address);
  }

  #add(id: string, name: string, address: string | undefined): Project {
    const known = this.project(id);
    if (known) return known;
    const project: Project = { id, name, state: "named", ...(address === undefined ? {} : { address }) };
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
