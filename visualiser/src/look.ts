// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The colours of the room with its light on and with its light off, and every step between.

export type Colour = readonly [number, number, number];

export interface Look {
  above: Colour;
  horizon: Colour;
  below: Colour;
  grid: Colour;
  glass: Colour;
  edge: Colour;
  ink: Colour;
  accent: Colour;
  glow: Colour;
  thread: Colour;
  agent: Colour;
  /** 0: light is painted on, as ink on paper. 1: light adds to what is behind it, as in the dark. */
  shine: number;
}

const colour = (hex: number): Colour => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export const DAY: Look = {
  above: colour(0xe6edf2), horizon: colour(0xffffff), below: colour(0xe9eff3), grid: colour(0xb4c6d2),
  glass: colour(0xf7fbfd), edge: colour(0x2f83a8), ink: colour(0x16303f), accent: colour(0x0b7aa8),
  glow: colour(0x7fb9d3), thread: colour(0x4b93b3), agent: colour(0xf07a1a), shine: 0,
};

export const NIGHT: Look = {
  above: colour(0x03060b), horizon: colour(0x0b1c2a), below: colour(0x04080e), grid: colour(0x1d4a61),
  glass: colour(0x0a1a27), edge: colour(0x8fdcff), ink: colour(0xe2f5ff), accent: colour(0x58cdfb),
  glow: colour(0x1c8fc9), thread: colour(0x3fb4e6), agent: colour(0xffa640), shine: 1,
};

/** `night` runs from 0 to 1. */
export function between(night: number): Look {
  const mix = (day: number, dark: number): number => day + (dark - day) * night;
  const mixed = (day: Colour, dark: Colour): Colour => [mix(day[0], dark[0]), mix(day[1], dark[1]), mix(day[2], dark[2])];
  return {
    above: mixed(DAY.above, NIGHT.above), horizon: mixed(DAY.horizon, NIGHT.horizon), below: mixed(DAY.below, NIGHT.below),
    grid: mixed(DAY.grid, NIGHT.grid), glass: mixed(DAY.glass, NIGHT.glass), edge: mixed(DAY.edge, NIGHT.edge),
    ink: mixed(DAY.ink, NIGHT.ink), accent: mixed(DAY.accent, NIGHT.accent), glow: mixed(DAY.glow, NIGHT.glow),
    thread: mixed(DAY.thread, NIGHT.thread), agent: mixed(DAY.agent, NIGHT.agent), shine: mix(DAY.shine, NIGHT.shine),
  };
}
