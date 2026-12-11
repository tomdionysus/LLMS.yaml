// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import type { Store } from "../src/ports.ts";
import { Settings } from "../src/settings.ts";

function memory(kept?: string): Store {
  const texts = new Map(kept === undefined ? [] : [["settings", kept]]);
  return { read: (name) => texts.get(name), write: (name, text) => { texts.set(name, text); } };
}

test("nothing is chosen on a first visit", () => {
  assert.deepEqual(new Settings(memory()).chosen, {});
});

test("what was chosen is there on the next visit, and only that", () => {
  const store = memory();
  new Settings(store).choose({ night: false });
  new Settings(store).choose({ distance: -0.5 });
  assert.deepEqual(new Settings(store).chosen, { night: false, distance: -0.5 });
  new Settings(store).choose({ night: true, reflections: false, animations: false });
  assert.deepEqual(new Settings(store).chosen, { night: true, distance: -0.5, reflections: false, animations: false });
});

test("a choice can be taken back", () => {
  const settings = new Settings(memory());
  settings.choose({ animations: true, reflections: false });
  settings.choose({ animations: undefined });
  assert.deepEqual(settings.chosen, { reflections: false });
});

test("two pages open at once do not undo each other's choices", () => {
  const store = memory();
  const [one, other] = [new Settings(store), new Settings(store)];
  one.choose({ night: false });
  other.choose({ reflections: false });
  assert.deepEqual(one.chosen, { night: false, reflections: false });
});

test("what makes no sense is left out", () => {
  for (const kept of ["", "{", "null", "3", "[]", '"night"']) assert.deepEqual(new Settings(memory(kept)).chosen, {}, kept);
  assert.deepEqual(new Settings(memory('{"night":"no","distance":1.5,"reflections":0,"animations":true,"more":1}')).chosen, { animations: true });
  assert.deepEqual(new Settings(memory('{"distance":"1"}')).chosen, {});
  assert.deepEqual(new Settings(memory('{"distance":-1}')).chosen, { distance: -1 });
});
