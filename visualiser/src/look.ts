// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The colours of the room with its light on and with its light off, and every step between.

export type Colour = readonly [number, number, number];

/** The colours of a panel. */
export interface Tint {
  glass: Colour;
  edge: Colour;
  ink: Colour;
  accent: Colour;
  glow: Colour;
}

export interface Look {
  above: Colour;
  horizon: Colour;
  below: Colour;
  grid: Colour;
  /** A project with a manifest, or that may have one. */
  panel: Tint;
  /** A project with none. */
  bare: Tint;
  thread: Colour;
  agent: Colour;
  /** What a person must not miss. */
  alarm: Colour;
  /** 0: light is painted on, as ink on paper. 1: light adds to what is behind it, as in the dark. */
  shine: number;
}

const colour = (hex: number): Colour => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export const DAY: Look = {
  above: colour(0xe6edf2), horizon: colour(0xffffff), below: colour(0xe9eff3), grid: colour(0xb4c6d2),
  panel: { glass: colour(0xf7fbfd), edge: colour(0x2f83a8), ink: colour(0x16303f), accent: colour(0x0b7aa8), glow: colour(0x7fb9d3) },
  bare: { glass: colour(0xfdfaf3), edge: colour(0xa5813a), ink: colour(0x3a3020), accent: colour(0x8a6518), glow: colour(0xdcc48c) },
  thread: colour(0x4b93b3), agent: colour(0xf07a1a), alarm: colour(0xc8101e), shine: 0,
};

export const NIGHT: Look = {
  above: colour(0x03060b), horizon: colour(0x0b1c2a), below: colour(0x04080e), grid: colour(0x1d4a61),
  panel: { glass: colour(0x0a1a27), edge: colour(0x8fdcff), ink: colour(0xe2f5ff), accent: colour(0x58cdfb), glow: colour(0x1c8fc9) },
  bare: { glass: colour(0x1c1810), edge: colour(0xecd39a), ink: colour(0xfbf3e0), accent: colour(0xe3bf6c), glow: colour(0x94763a) },
  thread: colour(0x3fb4e6), agent: colour(0xffa640), alarm: colour(0xff4d4d), shine: 1,
};

const mix = (one: number, other: number, way: number): number => one + (other - one) * way;
const mixed = (one: Colour, other: Colour, way: number): Colour => [mix(one[0], other[0], way), mix(one[1], other[1], way), mix(one[2], other[2], way)];

export const tint = (one: Tint, other: Tint, way: number): Tint => ({
  glass: mixed(one.glass, other.glass, way), edge: mixed(one.edge, other.edge, way), ink: mixed(one.ink, other.ink, way),
  accent: mixed(one.accent, other.accent, way), glow: mixed(one.glow, other.glow, way),
});

/** `night` runs from 0 to 1. */
export function between(night: number): Look {
  return {
    above: mixed(DAY.above, NIGHT.above, night), horizon: mixed(DAY.horizon, NIGHT.horizon, night),
    below: mixed(DAY.below, NIGHT.below, night), grid: mixed(DAY.grid, NIGHT.grid, night),
    panel: tint(DAY.panel, NIGHT.panel, night), bare: tint(DAY.bare, NIGHT.bare, night),
    thread: mixed(DAY.thread, NIGHT.thread, night), agent: mixed(DAY.agent, NIGHT.agent, night),
    alarm: mixed(DAY.alarm, NIGHT.alarm, night), shine: mix(DAY.shine, NIGHT.shine, night),
  };
}
