// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { face, frame } from "../src/frame.ts";

const origin = { x: 0, y: 0, z: 0 };
const lens = { across: 0.66, up: 0.41 };

const spin = (x: number, z: number, yaw: number): [number, number] =>
  [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)];

test("the focus takes a third of the view, on a screen of any shape", () => {
  for (const across of [0.41, 0.66, 0.74, 1]) {
    const { distance } = face(origin, [], [], 0, 0, { across, up: 0.41 });
    const [wide, high] = [1.9 / distance / across, 1.2 / distance / 0.41];
    assert.ok(Math.max(wide, high) > 0.333 && Math.min(wide, high) < 0.334, `${across}: ${wide} by ${high}`);
  }
  assert.ok(1.9 / face(origin, [], [], 0, 0, { across: 0.2, up: 0.41 }).distance / 0.2 < 0.81);
});

test("nothing is left in front of the focus, whatever it is and also when the view is to stay", () => {
  const inFront = { x: 0.5, y: 0, z: 4 };
  for (const [beside, others] of [[[inFront], []], [[], [inFront]]]) for (const stay of [false, true]) {
    const { yaw, distance } = face(origin, beside!, others!, 0, 0, lens, stay);
    const [x, near] = spin(inFront.x, inFront.z, yaw);
    assert.ok(near <= 0 || Math.abs(x) * distance / (distance - near) > 2.1, `${x} ${near}`);
  }
});

test("a view that is clear already is kept, and one that is to stay turns for nothing else", () => {
  const behind = { x: 9, y: 0, z: -12 };
  assert.equal(face(origin, [behind], [], 0, 0, lens).yaw, 0);
  const outOfSight = { x: 30, y: 0, z: 0 };
  assert.equal(face(origin, [outOfSight], [], 0, 0, lens, true).yaw, 0);
  const { yaw, distance } = face(origin, [outOfSight], [], 0, 0, lens);
  const [x, near] = spin(30, 0, yaw);
  assert.ok(near < 0 && Math.abs(x) / (distance - near) < lens.across);
});

test("every panel fits", () => {
  const panels = [origin, { x: 14, y: 2, z: 3 }, { x: -9, y: -3, z: -6 }];
  const { yaw, distance } = frame(origin, panels, 0.4, 0, lens, 8);
  for (const { x, y, z } of panels) {
    const away = distance - (x * Math.sin(yaw) + z * Math.cos(yaw));
    assert.ok(Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw)) / away < lens.across);
    assert.ok(Math.abs(y) / away < lens.up);
  }
});
