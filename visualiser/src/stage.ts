// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// All that is on the screen and how it moves: the panels, the lines and the agents. It draws nothing.

import type { About } from "./about.ts";
import type { Errand, Witness } from "./crawl.ts";
import { bare, type Graph, type Project } from "./graph.ts";
import type { Layout, Point } from "./layout.ts";

interface Looks {
  halfWidth: number;
  halfHeight: number;
  /** How far it has come into the room. This and the rest run from 0 to 1 and change smoothly. */
  shown: number;
  /** 0 is frosted; 1 is clear, its manifest read. */
  clear: number;
  /** Whether it is in the colours of a project with no manifest. */
  bare: number;
  /** How much it is the one looked at. */
  focus: number;
  /** How much it stands out: 1 for the focus and what is linked to it. */
  near: number;
  /** A light across it as its manifest arrives, which then dies away. */
  flash: number;
}

interface Hung extends Looks {
  project: Project;
  about?: About | undefined;
  turn: number;
  /** It was taken out, and fades from here. */
  leaving?: Point;
}

/** A project as a sheet of glass. */
export interface Sheet extends Looks {
  project: Project;
  about?: About | undefined;
  centre: Point;
  across: Point;
  up: Point;
}

/** A line hangs between two panels, as a curve with one middle point. */
export interface Thread {
  from: Point;
  middle: Point;
  to: Point;
  shown: number;
  near: number;
  stack: boolean;
}

export interface Agent {
  from: Point;
  middle: Point;
  to: Point;
  at: Point;
  /** How far along the line it is. */
  way: number;
  shown: number;
}

interface Journey {
  errand: Errand;
  way: number;
  shown: number;
  answered: boolean;
  land: () => void;
}

const JOURNEY = 1.7;
const WIDE = 1.9;
const HIGH = 1.2;
/** A panel with no manifest is smaller. */
const SMALL = 0.62;
/** One with no manifest, of which something else is known, lies between. */
const MIDDLE = 0.8;
/** The first agent of all has no line to follow, and comes down from this high. */
const FALL = 16;

const ease = (now: number, wanted: number, seconds: number, time: number): number =>
  Math.abs(wanted - now) < 0.0005 ? wanted : now + (wanted - now) * (1 - Math.exp(-seconds / time));

export function along(from: Point, middle: Point, to: Point, way: number): Point {
  const [a, b, c] = [(1 - way) * (1 - way), 2 * way * (1 - way), way * way];
  return {
    x: from.x * a + middle.x * b + to.x * c,
    y: from.y * a + middle.y * b + to.y * c,
    z: from.z * a + middle.z * b + to.z * c,
  };
}

function sag(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - length * 0.16, z: (from.z + to.z) / 2 };
}

export class Stage implements Witness {
  readonly #graph: Graph;
  readonly #layout: Layout;
  readonly #sheets = new Map<string, Hung>();
  readonly #threads = new Map<string, number>();
  readonly #journeys = new Set<Journey>();
  #focus: string | undefined;
  #beside = new Map<string, number>();
  #placed = 0;
  #whole = false;
  #yaw: number | undefined;
  #changing = true;

  constructor(graph: Graph, layout: Layout) {
    this.#graph = graph;
    this.#layout = layout;
  }

  /** Whether another step would change anything. A still room need not be drawn again. */
  get moving(): boolean {
    return this.#changing || this.#journeys.size > 0 || !this.#layout.still;
  }

  /** How many agents are out. */
  get out(): number {
    return this.#journeys.size;
  }

  focus(id: string | undefined): void {
    this.#focus = id === undefined ? undefined : this.#graph.project(id)?.id;
    if (this.#focus !== undefined && !this.#sheets.has(this.#focus)) this.#hang();
    this.#beside = this.#focus === undefined ? new Map<string, number>() : this.#graph.distances(this.#focus, 1);
    this.#changing = true;
  }

  /** Lights everything alike, or only the focus and what is beside it. */
  whole(on: boolean): void {
    this.#whole = on;
    this.#changing = true;
  }

  /** Which way the viewer is from the focus. Nothing new hangs in between. Undefined if the focus is not what they look at. */
  facing(yaw: number | undefined): void {
    this.#yaw = yaw;
  }

  /** Takes the graph as it is now. */
  refresh(): void {
    this.#hang();
    this.focus(this.#focus);
  }

  /**
   * Hangs every project whose place is known. One that was only opened, and is neither read nor linked
   * yet, has none: it would stay far from the projects that it turns out to be linked to.
   */
  #hang(): void {
    const edges = this.#graph.edges();
    const linked = new Set(edges.flatMap((edge) => [edge.from, edge.to]));
    const projects = this.#graph.projects().filter(({ id, state }) =>
      id === this.#focus || linked.has(id) || (state !== "named" && state !== "reading"));
    const ids = projects.map((project) => project.id);
    const wanted = new Set(ids);
    for (const [id, sheet] of this.#sheets) {
      const place = this.#layout.at(id);
      if (!wanted.has(id) && place) sheet.leaving = { x: place.x, y: place.y, z: place.z };
    }
    for (const project of projects) {
      const { id } = project;
      const hung = this.#sheets.get(id);
      if (hung) {
        hung.project = project;
        hung.about = this.#graph.about(project);
        delete hung.leaving;
        continue;
      }
      this.#sheets.set(id, {
        project, about: this.#graph.about(project),
        shown: 0, clear: 0, bare: bare(project) ? 1 : 0, focus: 0, near: 0, flash: 0, halfWidth: WIDE * SMALL, halfHeight: HIGH * SMALL,
        turn: Math.sin(this.#placed * 2.4 + 1) * 0.42,
      });
      this.#placed += 1;
    }
    const sight = this.#focus === undefined || this.#yaw === undefined ? undefined : { id: this.#focus, yaw: this.#yaw };
    this.#layout.arrange(ids, edges, sight);
  }

  departed(errand: Errand): void {
    this.#journeys.add({ errand, way: 0, shown: 0, answered: false, land: () => {} });
  }

  returning(errand: Errand): Promise<void> {
    const journey = [...this.#journeys].find((one) => one.errand === errand);
    if (!journey) return Promise.resolve();
    const { promise, resolve } = Promise.withResolvers<void>();
    journey.answered = true;
    journey.land = resolve;
    return promise;
  }

  arrived(errand: Errand): void {
    this.refresh();
    const project = this.#graph.project(errand.to);
    const sheet = project && this.#sheets.get(project.id);
    if (sheet && project.state === "read") sheet.flash = 1;
  }

  step(seconds: number): void {
    this.#layout.step(seconds);
    this.#changing = false;
    const towards = (now: number, wanted: number, time: number): number => {
      if (now !== wanted) this.#changing = true;
      return ease(now, wanted, seconds, time);
    };
    for (const [id, sheet] of this.#sheets) {
      if (sheet.leaving) {
        sheet.shown = towards(sheet.shown, 0, 0.3);
        if (sheet.shown < 0.01) this.#sheets.delete(id);
        continue;
      }
      const read = this.#graph.project(id)?.state === "read";
      const words = !read && Boolean(sheet.about?.words);
      const size = read ? 1 : words ? MIDDLE : SMALL;
      sheet.shown = towards(sheet.shown, 1, 0.7);
      sheet.clear = towards(sheet.clear, read ? 1 : words ? 0.7 : 0, 0.6);
      sheet.bare = towards(sheet.bare, bare(sheet.project) ? 1 : 0, 0.6);
      sheet.flash = towards(sheet.flash, 0, 0.7);
      sheet.focus = towards(sheet.focus, id === this.#focus ? 1 : 0, 0.35);
      sheet.near = towards(sheet.near, this.#whole || this.#beside.size === 0 || this.#beside.has(id) ? 1 : 0, 0.5);
      sheet.halfWidth = towards(sheet.halfWidth, WIDE * size, 0.45);
      sheet.halfHeight = towards(sheet.halfHeight, HIGH * size, 0.45);
    }
    const wanted = new Set<string>();
    for (const edge of this.#graph.edges()) {
      const key = `${edge.from} ${edge.to}`;
      wanted.add(key);
      this.#threads.set(key, towards(this.#threads.get(key) ?? 0, 1, 0.9));
    }
    for (const key of this.#threads.keys()) if (!wanted.has(key)) this.#threads.delete(key);
    for (const journey of this.#journeys) this.#travel(journey, seconds);
  }

  /** The panels as they are seen from `eye`. Each half turns to it, and the focus turns all the way. */
  sheets(eye: Point): Sheet[] {
    return [...this.#sheets.values()].flatMap(({ turn, leaving, project, ...looks }) => {
      const place = leaving ?? this.#layout.at(project.id);
      if (!place) return [];
      const centre = { x: place.x, y: place.y - (1 - looks.shown) * 0.8, z: place.z };
      const [dx, dy, dz] = [eye.x - centre.x, eye.y - centre.y, eye.z - centre.z];
      const yaw = Math.atan2(dx, dz) + turn * (1 - looks.focus);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz)) * (0.45 + 0.55 * looks.focus);
      return [{
        ...looks, project, centre,
        across: { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) },
        up: { x: -Math.sin(yaw) * Math.sin(pitch), y: Math.cos(pitch), z: -Math.cos(yaw) * Math.sin(pitch) },
      }];
    });
  }

  threads(): Thread[] {
    return this.#graph.edges().flatMap((edge) => {
      const [from, to] = [this.#layout.at(edge.from), this.#layout.at(edge.to)];
      if (!from || !to) return [];
      const [one, other] = [this.#sheets.get(edge.from), this.#sheets.get(edge.to)];
      const lit = this.#whole || this.#focus === undefined ? 0.6 : 0;
      const beside = Math.max(lit, one?.focus ?? 0, other?.focus ?? 0);
      return [{
        from, to, middle: sag(from, to), near: beside,
        shown: this.#threads.get(`${edge.from} ${edge.to}`) ?? 0,
        stack: edge.links.some((link) => link.kind === "stack"),
      }];
    });
  }

  agents(): Agent[] {
    return [...this.#journeys].flatMap((journey) => {
      const to = this.#layout.at(journey.errand.to);
      if (!to) return [];
      const start = journey.errand.from === undefined ? undefined : this.#layout.at(journey.errand.from);
      const from = start ?? { x: to.x, y: to.y + FALL, z: to.z };
      const middle = start ? sag(from, to) : { x: to.x, y: to.y + FALL / 2, z: to.z };
      return [{ from, middle, to, way: journey.way, shown: journey.shown, at: along(from, middle, to, journey.way) }];
    });
  }

  /** An agent slows as it nears the end, and goes the last of the way when its answer has come. */
  #travel(journey: Journey, seconds: number): void {
    const left = (journey.answered ? 1.05 : 0.9) - journey.way;
    journey.way += Math.max(0, Math.min(seconds / JOURNEY, left * (1 - Math.exp(-seconds / 0.22))));
    journey.shown = ease(journey.shown, 1, seconds, 0.15);
    if (journey.way < 1) return;
    this.#journeys.delete(journey);
    this.#changing = true;
    journey.land();
  }
}
