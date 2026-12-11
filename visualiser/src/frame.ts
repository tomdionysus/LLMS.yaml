// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Where to stand: before one project with nothing in front of it, or back where all of them fit.

import type { Point } from "./layout.ts";

export interface Lens {
  /** How far the view reaches from its middle at a distance of 1: to the side, and up. */
  across: number;
  up: number;
}

export interface Place {
  yaw: number;
  distance: number;
}

const WIDE = 2.1;
const HIGH = 1.4;
const TURNS = 48;
/** The focus takes this much of the view, and never more of its width than MOST. */
const SHARE = 1 / 3;
const MOST = 0.8;
/** The size of a panel, from its middle. */
const PANEL = { wide: 1.9, high: 1.2 };

interface Seen {
  x: number;
  y: number;
  /** Towards the viewer. */
  near: number;
}

function seen(point: Point, target: Point, yaw: number, pitch: number): Seen {
  const [dx, dy, dz] = [point.x - target.x, point.y - target.y, point.z - target.z];
  const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  return {
    x: dx * Math.cos(yaw) - dz * Math.sin(yaw),
    y: dy * Math.cos(pitch) - ahead * Math.sin(pitch),
    near: dy * Math.sin(pitch) + ahead * Math.cos(pitch),
  };
}

/** The least distance from which every panel is whole on the screen. */
function fit(panels: Seen[], lens: Lens): number {
  return Math.max(...panels.map((one) =>
    one.near + Math.max((Math.abs(one.x) + WIDE) / lens.across, (Math.abs(one.y) + HIGH) / lens.up)));
}

/** How much the panels lie over one another. */
function hidden(panels: Seen[], distance: number): number {
  const flat = panels.map(({ x, y, near }) => {
    const scale = distance / Math.max(distance - near, 1);
    return { x: x * scale, y: y * scale, wide: WIDE * scale, high: HIGH * scale };
  });
  let sum = 0;
  flat.forEach((one, index) => {
    for (const other of flat.slice(index + 1)) sum += overlap(one, other);
  });
  return sum;
}

interface Flat {
  x: number;
  y: number;
  wide: number;
  high: number;
}

function overlap(one: Flat, other: Flat): number {
  const wide = Math.min(one.x + one.wide, other.x + other.wide) - Math.max(one.x - one.wide, other.x - other.wide);
  const high = Math.min(one.y + one.high, other.y + other.high) - Math.max(one.y - one.high, other.y - other.high);
  return wide > 0 && high > 0 ? wide * high : 0;
}

/** The yaws to choose from, with how far round each is. The first is the one there is now. */
const turns = (now: number): { yaw: number; round: number }[] => Array.from({ length: TURNS }, (_, turn) => {
  const round = ((turn + TURNS / 2) % TURNS - TURNS / 2) * (2 * Math.PI / TURNS);
  return { yaw: now + round, round: Math.abs(round) };
});

/**
 * Stands before the focus so that it takes a third of the view, with nothing in front of it and as many
 * as may be of those beside it in sight. With `stay` the view turns only if something is in front.
 */
export function face(focus: Point, beside: Point[], others: Point[], now: number, pitch: number, lens: Lens, stay = false): Place {
  const { wide, high } = PANEL;
  const distance = Math.max(wide / (MOST * lens.across), Math.min(wide / (SHARE * lens.across), high / (SHARE * lens.up)));
  const own: Flat = { x: 0, y: 0, wide: WIDE, high: HIGH };
  const places = turns(now).map(({ yaw, round }) => {
    const flat = (panels: Point[]): (Flat & { before: boolean })[] => panels.flatMap((panel) => {
      const { x, y, near } = seen(panel, focus, yaw, pitch);
      if (near > distance - 0.5) return [];
      const scale = distance / (distance - near);
      return [{ x: x * scale, y: y * scale, wide: WIDE * scale, high: HIGH * scale, before: near > 0 }];
    });
    const near = flat(beside);
    const inFront = [...near, ...flat(others)].reduce((sum, one) => sum + (one.before ? overlap(own, one) : 0), 0);
    const view: Flat = { x: 0, y: 0, wide: lens.across * distance, high: lens.up * distance };
    let cost = inFront * 1000 + round * 1.5 + (beside.length - near.length) * 4;
    near.forEach((one, index) => {
      cost += 4 * (1 - overlap(view, one) / (4 * one.wide * one.high)) + overlap(own, one);
      for (const other of near.slice(index + 1)) cost += overlap(one, other) * 0.5;
    });
    return { yaw, distance, cost, inFront };
  });
  const best = stay && places[0]?.inFront === 0 ? places[0] : places.reduce((one, other) => (other.cost < one.cost ? other : one));
  return { yaw: best.yaw, distance };
}

/**
 * Looks from all round, and prefers the clearest view, then the one that turns and draws back least.
 * Every panel fits.
 */
export function frame(target: Point, panels: Point[], now: number, pitch: number, lens: Lens, nearest: number): Place {
  const places = turns(now).map(({ yaw, round }) => {
    const all = panels.map((panel) => seen(panel, target, yaw, pitch));
    const distance = Math.max(nearest, fit(all, lens));
    return { yaw, distance, cost: hidden(all, distance) + round * 1.5 + distance * 0.15 };
  });
  const best = places.reduce((one, other) => (other.cost < one.cost ? other : one));
  return { yaw: best.yaw, distance: best.distance };
}
