// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Graph } from "../src/graph.ts";
import { readManifest } from "../src/manifest.ts";

function read(graph: Graph, name: string, rest: string) {
  const reading = readManifest(`project: { name: ${name}, description: A project }\n${rest}`);
  assert.ok(reading.ok);
  const project = graph.at(`https://example.org/${name}/LLMS.yaml`, name);
  graph.read(project, reading.manifest);
  return project;
}

test("an entry with no address is the project of that name elsewhere in the same manifest, and in no other", () => {
  const graph = new Graph();
  const one = read(graph, "One", `
dependencies:
  - { name: Shared, description: No address }
  - { name: Alone }
stack:
  name: Pile
  projects:
    - { name: Shared, repository: "https://github.com/someone/shared" }
`);
  const two = read(graph, "Two", "dependencies: [{ name: Shared }]");
  assert.deepEqual(graph.projects().map((project) => project.name), ["One", "Shared", "Alone", "Two", "Shared"]);
  const [joined, , other] = graph.edges();
  assert.equal(joined?.from, one.id);
  assert.deepEqual(joined?.links.map((link) => link.kind), ["dependency", "stack"]);
  assert.match(graph.project(joined!.to)?.address ?? "", /someone\/shared/);
  assert.equal(other?.from, two.id);
  assert.notEqual(other?.to, joined?.to);
});
