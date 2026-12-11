// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { test } from "node:test";
import { BrowserStore } from "../src/adapters/store.ts";

/** A browser's storage with room for texts of five characters. */
function small() {
  const texts = new Map<string, string>();
  const storage = {
    getItem: (key: string) => texts.get(key) ?? null,
    setItem: (key: string, text: string) => {
      if (text.length > 5) throw new Error("It is full.");
      texts.set(key, text);
    },
    removeItem: (key: string) => void texts.delete(key),
  };
  return { texts, storage: storage as unknown as Storage };
}

test("the store keeps a text under its own prefix, and nothing old when the new one does not fit", () => {
  const { texts, storage } = small();
  const store = new BrowserStore(() => storage, "ours.");
  assert.equal(store.read("view"), undefined);
  store.write("view", "one");
  assert.deepEqual([store.read("view"), [...texts.keys()]], ["one", ["ours.view"]]);
  store.write("view", "far too long");
  assert.equal(store.read("view"), undefined);
});

test("a browser that forbids storage is no trouble", () => {
  const store = new BrowserStore(() => { throw new Error("Forbidden."); }, "ours.");
  store.write("view", "one");
  assert.equal(store.read("view"), undefined);
});
