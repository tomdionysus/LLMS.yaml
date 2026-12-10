// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as turn } from "node:timers/promises";
import { Crawler } from "../src/crawl.ts";
import { Graph } from "../src/graph.ts";
import { Layout } from "../src/layout.ts";
import { readManifest, type Manifest } from "../src/manifest.ts";
import { Stage } from "../src/stage.ts";
import { Visit } from "../src/visit.ts";

const raw = (name: string): string => `https://raw.githubusercontent.com/someone/${name}/HEAD/LLMS.yaml`;

/** Each manifest is the names of the projects it depends on. */
function arrange(manifests: Record<string, string[]> = {}) {
  const graph = new Graph();
  const stage = new Stage(graph, new Layout());
  const fetched: string[] = [];
  const fetcher = {
    get: (url: string) => {
      if (!url.endsWith("LLMS.yaml")) return Promise.resolve({ kind: "absent" } as const);
      fetched.push(url);
      const name = new URL(url).pathname.split("/")[2] ?? "";
      const links = manifests[name]?.map((one) => `  - {name: ${one}, repository: "https://github.com/someone/${one}"}\n`);
      if (!links) return Promise.resolve({ kind: "absent" } as const);
      const named = links.length > 0 ? `dependencies:\n${links.join("")}` : "";
      return Promise.resolve({ kind: "text", text: `project:\n  name: ${name}\n  description: A project.\n${named}` } as const);
    },
    picture: () => Promise.resolve(undefined),
  };
  const addresses: string[] = [];
  const crawler = new Crawler(fetcher, graph, stage, { parallel: 4, reach: 3 });
  const visit = new Visit(graph, crawler, stage, { push: (hash) => addresses.push(hash) });
  /** Runs the room until every agent is home. */
  const settle = async (): Promise<void> => {
    for (let quiet = 0; quiet < 5; quiet = stage.out === 0 ? quiet + 1 : 0) {
      for (let step = 0; step < 40; step++) stage.step(0.1);
      await turn();
    }
  };
  const room = (): string[] => graph.projects().map((project) => project.name).sort();
  const loaded = (): string[] => visit.loaded.map((project) => project.name).sort();
  return { visit, stage, addresses, fetched, settle, room, loaded };
}

/** A plant names a pump and a valve, and the pump names a motor and the valve. */
async function plant() {
  const run = arrange({ plant: ["pump", "valve"], pump: ["motor", "valve"] });
  run.visit.open("github.com/someone/plant");
  await run.settle();
  return run;
}

const names = (visit: Visit): string[] => visit.trail.map((project) => project.name);

test("opening a repository looks at it and sends for its manifest", () => {
  const { visit, addresses, fetched } = arrange();
  assert.equal(visit.open("github.com/someone/pump"), true);
  assert.equal(visit.focus?.name, "pump");
  assert.equal(addresses.length, 1);
  assert.equal(fetched.length, 1);
});

test("what is not an address is refused and changes nothing", () => {
  const { visit, addresses, fetched } = arrange();
  assert.equal(visit.open("not a repository"), false);
  assert.equal(visit.focus, undefined);
  assert.deepEqual([addresses, fetched], [[], []]);
});

test("the trail names each project once, the latest last", () => {
  const { visit, addresses } = arrange();
  visit.open("github.com/someone/pump");
  const pump = visit.focus!.id;
  visit.open("github.com/someone/valve");
  visit.look(pump);
  visit.look(pump);
  assert.deepEqual(names(visit), ["valve", "pump"]);
  assert.equal(addresses.length, 3);
});

test("going back looks at what was looked at, and adds no address of its own", () => {
  const { visit, addresses } = arrange();
  visit.open("github.com/someone/pump");
  visit.open("github.com/someone/valve");
  visit.arrive(addresses[0]!);
  assert.equal(visit.focus?.name, "pump");
  assert.equal(addresses.length, 2);
});

test("a page's address opens the same projects for someone else", () => {
  const first = arrange();
  first.visit.open("github.com/someone/pump");
  first.visit.open("github.com/someone/valve");
  const second = arrange();
  second.visit.arrive(first.addresses.at(-1)!);
  assert.equal(second.visit.focus?.name, "valve");
  assert.equal(second.fetched.length, 2);
});

test("what is loaded is what was opened and what was read", async () => {
  const run = await plant();
  assert.deepEqual(run.room(), ["motor", "plant", "pump", "valve"]);
  assert.deepEqual(run.loaded(), ["plant", "pump"]);
  run.visit.open("github.com/someone/unwritten");
  await run.settle();
  assert.deepEqual(run.loaded(), ["plant", "pump", "unwritten"]);
});

test("removing a project takes out what only it named, and it stays out", async () => {
  const run = await plant();
  run.visit.remove(raw("pump"));
  await run.settle();
  assert.deepEqual(run.room(), ["plant", "valve"]);
  assert.equal(run.visit.focus?.name, "plant");
  assert.deepEqual(run.stage.sheets({ x: 0, y: 0, z: 9 }).map((sheet) => sheet.project.name).sort(), ["plant", "valve"]);
  run.visit.open("github.com/someone/pump");
  await run.settle();
  assert.deepEqual(run.room(), ["motor", "plant", "pump", "valve"]);
  assert.equal(run.stage.threads().length, 4);
});

test("removing what was opened keeps what was read through it, for someone else too", async () => {
  const run = await plant();
  run.visit.remove(raw("plant"));
  await run.settle();
  assert.deepEqual(run.room(), ["motor", "pump", "valve"]);
  assert.equal(run.visit.focus?.name, "pump");
  const other = arrange({ plant: ["pump", "valve"], pump: ["motor", "valve", "plant"] });
  other.visit.arrive(run.addresses.at(-1)!);
  await other.settle();
  assert.deepEqual(other.room(), ["motor", "pump", "valve"]);
});

test("going back undoes a removal, and going forward does it again", async () => {
  const run = await plant();
  run.visit.remove(raw("pump"));
  run.visit.arrive(run.addresses[0]!);
  await run.settle();
  assert.deepEqual(run.loaded(), ["plant", "pump"]);
  run.visit.arrive(run.addresses[1]!);
  await run.settle();
  assert.deepEqual(run.room(), ["plant", "valve"]);
});

test("removing everything leaves an empty room, and forgets what was taken out", async () => {
  const run = await plant();
  run.visit.remove(raw("pump"));
  run.visit.clear();
  run.visit.clear();
  await run.settle();
  assert.deepEqual([run.room(), run.visit.trail, run.visit.focus], [[], [], undefined]);
  assert.equal(run.addresses.length, 3);
  run.visit.open("github.com/someone/plant");
  await run.settle();
  assert.deepEqual(run.loaded(), ["plant", "pump"]);
});

test("removing the last project that is loaded empties the room", async () => {
  const run = arrange({ plant: ["pump"] });
  run.visit.open("github.com/someone/plant");
  await run.settle();
  run.visit.remove(raw("plant"));
  assert.deepEqual(run.room(), []);
});

test("what is taken out while its agent is away does not come back with it", async () => {
  const run = arrange({ plant: ["pump"] });
  run.visit.open("github.com/someone/plant");
  run.visit.clear();
  await run.settle();
  assert.deepEqual(run.room(), []);
});

function file(name: string, links: string[], repository?: string): Manifest {
  const named = links.map((one) => `  - {name: ${one}, repository: "https://github.com/someone/${one}"}\n`).join("");
  const reading = readManifest(`project:\n  name: ${name}\n  description: A project.\n`
    + `${repository ? `  repository: ${repository}\n` : ""}dependencies:\n${named}`);
  assert.ok(reading.ok);
  return reading.manifest;
}

test("a file with no address is drawn and followed, and is never fetched", async () => {
  const run = arrange({ pump: ["motor"] });
  run.visit.give(file("sketch", ["pump"]));
  await run.settle();
  assert.equal(run.visit.focus?.name, "sketch");
  assert.deepEqual(run.room(), ["motor", "pump", "sketch"]);
  assert.deepEqual(run.fetched, [raw("pump"), raw("motor")]);
});

test("a file takes the place of the project it says it is", async () => {
  const run = await plant();
  run.visit.give(file("pump", ["gauge"], "https://github.com/someone/pump"));
  await run.settle();
  assert.deepEqual(run.room(), ["gauge", "plant", "pump", "valve"]);
  assert.equal(run.visit.focus?.id, raw("pump"));
});

test("a file given while its project is being fetched is kept", async () => {
  const run = arrange({ pump: ["motor"] });
  run.visit.open("github.com/someone/pump");
  run.visit.give(file("pump", ["gauge"], "https://github.com/someone/pump"));
  await run.settle();
  assert.deepEqual(run.room(), ["gauge", "pump"]);
});

test("going back brings back a file that was taken out", async () => {
  const run = arrange({});
  run.visit.give(file("sketch", ["pump"]));
  run.visit.clear();
  run.visit.arrive(run.addresses[0]!);
  await run.settle();
  assert.deepEqual(run.room(), ["pump", "sketch"]);
  const other = arrange({});
  other.visit.arrive(run.addresses[0]!);
  await other.settle();
  assert.deepEqual([other.room(), other.fetched], [[], []]);
});
