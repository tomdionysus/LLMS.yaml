// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readManifest } from "../src/manifest.ts";

const read = (name: string) => readManifest(readFileSync(new URL(`../../examples/${name}/LLMS.yaml`, import.meta.url), "utf8"));
const problem = (text: string) => {
  const reading = readManifest(text);
  return reading.ok ? undefined : reading.problem;
};

test("the Flint example gives its links, and whose interface it uses", () => {
  const reading = read("flint");
  assert.ok(reading.ok);
  assert.equal(reading.manifest.stack, "Stone");
  assert.deepEqual([reading.manifest.version, reading.manifest.checked], ["0.9.3", "0.9.2"]);
  assert.deepEqual(reading.manifest.links.map((link) => `${link.kind} ${link.name}`), [
    "dependency Pebble", "dependency OpenSSL", "dependency TLC", "dependency Slate", "dependency Dynamo", "stack Pebble", "stack Slate",
  ]);
  assert.deepEqual(reading.manifest.links[0]?.uses, ["Pebble wire protocol"]);
});

test("what is malformed is left out and the rest is kept", () => {
  const reading = readManifest("project: {name: A, description: B, kind: [x]}\ndependencies: [3, {name: 4}, {name: C, url: [1]}]\nstack: 5\nstandards: {a: b}\n");
  assert.ok(reading.ok);
  assert.deepEqual(reading.manifest, {
    name: "A", description: "B", interfaces: [], standards: [], links: [{ name: "C", kind: "dependency", uses: [] }],
  });
});

test("a file that is not a manifest says why", () => {
  assert.match(problem("project: [") ?? "", /not valid YAML/);
  assert.match(problem("a: 1\na: 2\n") ?? "", /not valid YAML/);
  assert.match(problem("<html><body>Not here</body></html>") ?? "", /name and a description/);
  assert.match(problem("") ?? "", /name and a description/);
  assert.match(problem("project: &p {name: A, description: B}\nb: *p\n") ?? "", /may not use/);
  assert.match(problem("__proto__: {project: {name: A, description: B}}") ?? "", /name and a description/);
});
