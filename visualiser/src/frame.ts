// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Where to stand so that the panels hide one another least and all of them fit.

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

/** How much the panels lie over one another: the focus (the first) counts most, and bystanders only over a panel. */
function hidden(panels: Seen[], bystanders: Seen[], distance: number): number {
  const flat = [...panels, ...bystanders].map(({ x, y, near }) => {
    const scale = distance / Math.max(distance - near, 1);
    return { x: x * scale, y: y * scale, wide: WIDE * scale, high: HIGH * scale };
  });
  let sum = 0;
  flat.slice(0, panels.length).forEach((one, index) => flat.slice(index + 1).forEach((other) => {
    const wide = Math.min(one.x + one.wide, other.x + other.wide) - Math.max(one.x - one.wide, other.x - other.wide);
    const high = Math.min(one.y + one.high, other.y + other.high) - Math.max(one.y - one.high, other.y - other.high);
    if (wide > 0 && high > 0) sum += wide * high * (index === 0 ? 4 : 1);
  }));
  return sum;
}

/**
 * Looks from all round, and prefers the clearest view, then the one that turns and draws back least.
 * The panels must fit; the bystanders need not, but are better out of the way.
 */
export function frame(
  target: Point, panels: Point[], now: Place, pitch: number, lens: Lens, nearest: number, bystanders: Point[] = [],
): Place {
  const places = Array.from({ length: TURNS }, (_, turn) => {
    const round = ((turn + TURNS / 2) % TURNS - TURNS / 2) * (2 * Math.PI / TURNS);
    const yaw = now.yaw + round;
    const from = (panel: Point): Seen => seen(panel, target, yaw, pitch);
    const all = panels.map(from);
    const distance = Math.max(nearest, fit(all, lens));
    return { yaw, distance, cost: hidden(all, bystanders.map(from), distance) + Math.abs(round) * 1.5 + distance * 0.15 };
  });
  const best = places.reduce((one, other) => (other.cost < one.cost ? other : one));
  return { yaw: best.yaw, distance: best.distance };
}
