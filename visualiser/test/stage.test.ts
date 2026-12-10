// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { Graph } from "../src/graph.ts";
import { Layout } from "../src/layout.ts";
import { readManifest } from "../src/manifest.ts";
import { Stage } from "../src/stage.ts";

const TWO = "https://example.org/two";
const eye = { x: 0, y: 6, z: 20 };

function room() {
  const graph = new Graph();
  const reading = readManifest(`
project: { name: One, description: The first }
dependencies:
  - { name: Two, url: "${TWO}" }
  - { name: Three, url: "https://example.org/three" }
`);
  assert.ok(reading.ok);
  const one = graph.at("https://example.org/LLMS.yaml", "one");
  graph.read(one, reading.manifest);
  const stage = new Stage(graph, new Layout());
  stage.refresh();
  stage.focus(one.id);
  return { stage, one };
}

function run(stage: Stage, seconds: number) {
  for (let step = 0; step < seconds * 60; step += 1) stage.step(1 / 60);
}

test("an agent waits for its answer, and the answer waits for the agent", async () => {
  const { stage, one } = room();
  const errand = { from: one.id, to: TWO };
  stage.departed(errand);
  run(stage, 10);
  assert.equal(stage.out, 1);
  assert.ok(stage.agents()[0]!.way <= 0.9);
  let landed = false;
  const back = stage.returning(errand).then(() => { landed = true; });
  await Promise.resolve();
  assert.equal(landed, false);
  run(stage, 1);
  await back;
  assert.equal(stage.out, 0);
});

test("an answer that comes at once still takes the whole journey", () => {
  const { stage, one } = room();
  const errand = { from: one.id, to: TWO };
  stage.departed(errand);
  void stage.returning(errand);
  run(stage, 1);
  assert.equal(stage.out, 1);
  run(stage, 2);
  assert.equal(stage.out, 0);
});

test("the focus faces the viewer, what has been read is clear, and the room comes to rest", () => {
  const { stage, one } = room();
  run(stage, 60);
  assert.equal(stage.moving, false);
  const [focus, other] = stage.sheets(eye);
  assert.equal(focus?.project.id, one.id);
  assert.deepEqual([focus?.clear, focus?.focus, other?.clear, other?.focus], [1, 1, 0, 0]);
  const { across, up, centre } = focus!;
  for (const axis of [across, up]) {
    const off = axis.x * (eye.x - centre.x) + axis.y * (eye.y - centre.y) + axis.z * (eye.z - centre.z);
    assert.ok(Math.abs(off) < 1e-6);
    assert.ok(Math.abs(Math.hypot(axis.x, axis.y, axis.z) - 1) < 1e-9);
  }
  assert.ok(stage.threads().every((thread) => thread.shown === 1 && thread.near === 1));
});
