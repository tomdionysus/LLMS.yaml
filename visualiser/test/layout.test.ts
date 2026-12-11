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

function settled(): { layout: Layout; seconds: number } {
  const layout = new Layout();
  layout.arrange(ids, links);
  let frames = 0;
  while (!layout.still && frames < 60 * 30) {
    layout.step(1 / 60);
    frames += 1;
  }
  return { layout, seconds: frames / 60 };
}

test("a graph comes to rest with its panels apart, in three dimensions, and always alike", () => {
  const { layout, seconds } = settled();
  assert.ok(layout.still, "still moving after half a minute");
  for (const a of ids) for (const b of ids) if (a < b) assert.ok(between(layout, a, b) > 2.5, `${a} ${b} ${between(layout, a, b)}`);
  for (const axis of ["x", "y", "z"] as const) {
    const places = ids.map((id) => layout.at(id)?.[axis] ?? 0);
    assert.ok(Math.max(...places) - Math.min(...places) > 6, axis);
  }
  const again = settled();
  assert.equal(again.seconds, seconds);
  assert.deepEqual(again.layout.at("p9"), layout.at("p9"));
});

test("a new project starts beside the one that named it, and nothing jumps", () => {
  const { layout } = settled();
  const before = { ...layout.at("p5") };
  layout.arrange([...ids, "new"], [...links, { from: "p5", to: "new" }]);
  assert.deepEqual({ ...layout.at("p5") }, before);
  assert.ok(between(layout, "p5", "new") < 3);
  let last = { ...layout.at("new")! };
  for (let frame = 0; frame < 300; frame += 1) {
    layout.step(1 / 60);
    const now = layout.at("new")!;
    assert.ok(Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) <= 9 / 60 + 1e-9);
    last = { ...now };
  }
});

test("a long pause does not throw it about, and a project can leave", () => {
  const layout = new Layout();
  layout.arrange(["a", "b"], [{ from: "a", to: "b" }]);
  layout.step(3600);
  assert.ok(between(layout, "a", "b") < 5);
  layout.arrange(["a"], [{ from: "a", to: "b" }]);
  assert.equal(layout.at("b"), undefined);
  layout.step(1);
});

test("the panels spread without the graph changing its shape, smoothly or at once, and come to rest", () => {
  const { layout } = settled();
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
