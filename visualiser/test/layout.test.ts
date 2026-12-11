// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Layout } from "../src/layout.ts";

const ids = Array.from({ length: 24 }, (_, index) => `p${index}`);
const links = ids.slice(1).map((to, index) => ({ from: ids[Math.floor(index / 3)] ?? "p0", to }));
const between = (layout: Layout, a: string, b: string) => {
  const [one, other] = [layout.at(a), layout.at(b)];
  assert.ok(one && other);
  return Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);
};

function settled(): Layout {
  const layout = new Layout();
  layout.arrange(ids, links);
  return layout;
}

test("a graph hangs with its panels apart, in three dimensions, and always alike", () => {
  const layout = settled();
  assert.ok(layout.still);
  for (const a of ids) for (const b of ids) if (a < b) assert.ok(between(layout, a, b) > 2.5, `${a} ${b} ${between(layout, a, b)}`);
  for (const axis of ["x", "y", "z"] as const) {
    const places = ids.map((id) => layout.at(id)?.[axis] ?? 0);
    assert.ok(Math.max(...places) - Math.min(...places) > 6, axis);
  }
  assert.ok(ids.every((id) => Math.abs(layout.at(id)!.y) <= layout.depth));
  assert.deepEqual(settled().at("p9"), layout.at("p9"));
});

test("projects that are found a few at a time hang apart, near what names them, and move nothing", () => {
  const layout = new Layout();
  for (let known = 1; known <= ids.length; known = known * 3 + 1) {
    const before = ids.map((id) => layout.at(id));
    layout.arrange(ids.slice(0, known), links);
    layout.step(1);
    before.forEach((place, index) => { if (place) assert.deepEqual(layout.at(ids[index]!), place); });
  }
  layout.arrange(ids, links);
  for (const a of ids) for (const b of ids) if (a < b) assert.ok(between(layout, a, b) > 2.5, `${a} ${b} ${between(layout, a, b)}`);
  for (const { from, to } of links) assert.ok(between(layout, from, to) < 14, `${from} ${to} ${between(layout, from, to)}`);
});

test("nothing new hangs in front of the project that is looked at", () => {
  for (const yaw of [0, 1, 2.5, 4]) {
    const layout = new Layout();
    layout.arrange(["p0"], links, { id: "p0", yaw });
    const centre = layout.at("p0")!;
    for (const known of [3, 9, 24]) layout.arrange(ids.slice(0, known), links, { id: "p0", yaw });
    for (const id of ids.slice(1)) {
      const { x, z } = layout.at(id)!;
      assert.ok((x - centre.x) * Math.sin(yaw) + (z - centre.z) * Math.cos(yaw) < -1.4, id);
    }
    for (const a of ids) for (const b of ids) if (a < b) assert.ok(between(layout, a, b) > 2.2, `${a} ${b} ${between(layout, a, b)}`);
  }
});

test("a project can leave, and the others stay", () => {
  const layout = settled();
  const before = layout.at("p5");
  layout.arrange(ids.slice(0, 20), links);
  assert.equal(layout.at("p21"), undefined);
  assert.deepEqual(layout.at("p5"), before);
});

test("the panels spread without the graph changing its shape, smoothly or at once, and come to rest", () => {
  const layout = settled();
  const before = layout.at("p9")!;
  const apart = between(layout, "p1", "p9");
  layout.spreadTo(2, false);
  assert.deepEqual(layout.at("p9"), before);
  assert.deepEqual(layout.heading("p9"), { x: before.x * 2, y: before.y * 2, z: before.z * 2 });
  assert.equal(layout.still, false);
  layout.step(1 / 60);
  assert.ok(between(layout, "p1", "p9") > apart && between(layout, "p1", "p9") < apart * 1.1);
  for (let frame = 0; frame < 300; frame += 1) layout.step(1 / 60);
  assert.ok(layout.still);
  assert.ok(Math.abs(between(layout, "p1", "p9") - apart * 2) < 1e-9);
  layout.spreadTo(1, true);
  assert.deepEqual(layout.at("p9"), before);
  assert.ok(layout.still);
});
