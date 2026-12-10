// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { frame } from "../src/frame.ts";

const origin = { x: 0, y: 0, z: 0 };
const lens = { across: 0.66, up: 0.41 };

test("a panel hidden behind the focus is brought out from behind it", () => {
  const behind = { x: 0, y: 0, z: -8 };
  const { yaw, distance } = frame(origin, [origin, behind], { yaw: 0, distance: 10 }, 0, lens, 8);
  const scale = distance / (distance + 8 * Math.cos(yaw));
  const side = Math.abs(8 * Math.sin(yaw)) * scale;
  const covered = Math.max(0, 2.1 + 2.1 * scale - side) / (4.2 * scale);
  assert.ok(covered < 0.05, `${covered} of its width is hidden`);
});

test("a view that is clear already is kept", () => {
  const beside = { x: 6, y: 0, z: 0 };
  assert.equal(frame(origin, [origin, beside], { yaw: 0, distance: 10 }, 0, lens, 8).yaw, 0);
});

test("every panel fits", () => {
  const panels = [origin, { x: 14, y: 2, z: 3 }, { x: -9, y: -3, z: -6 }];
  const { yaw, distance } = frame(origin, panels, { yaw: 0.4, distance: 10 }, 0, lens, 8);
  for (const { x, y, z } of panels) {
    const away = distance - (x * Math.sin(yaw) + z * Math.cos(yaw));
    assert.ok(Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw)) / away < lens.across);
    assert.ok(Math.abs(y) / away < lens.up);
  }
});

test("a bystander in front of a panel is moved away from", () => {
  const beside = { x: 6, y: 0, z: 0 };
  const inFront = { x: 4, y: 0, z: 4 };
  const { yaw } = frame(origin, [origin, beside], { yaw: 0, distance: 10 }, 0, lens, 8, [inFront]);
  assert.notEqual(yaw, 0);
});
