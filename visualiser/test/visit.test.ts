// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as turn } from "node:timers/promises";
import { Crawler } from "../src/crawl.ts";
import { Graph } from "../src/graph.ts";
import { Layout } from "../src/layout.ts";
import { Stage } from "../src/stage.ts";
import { Visit } from "../src/visit.ts";

const raw = (name: string): string => `https://raw.githubusercontent.com/someone/${name}/HEAD/LLMS.yaml`;

/** Each manifest is the names of the projects it depends on. */
function arrange(manifests: Record<string, string[]> = {}, kept = new Map<string, string>()) {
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
  const replaced: string[] = [];
  const crawler = new Crawler(fetcher, graph, stage, { parallel: 4, reach: 3 });
  const visit = new Visit(graph, crawler, stage, { push: (hash) => addresses.push(hash), replace: (hash) => replaced.push(hash) },
    { read: (name) => kept.get(name), write: (name, text) => void kept.set(name, text) });
  /** Runs the room until every agent is home. */
  const settle = async (): Promise<void> => {
    for (let quiet = 0; quiet < 5; quiet = stage.out === 0 ? quiet + 1 : 0) {
      for (let step = 0; step < 40; step++) stage.step(0.1);
      await turn();
    }
  };
  const room = (): string[] => graph.projects().map((project) => project.name).sort();
  const loaded = (): string[] => visit.loaded.map((project) => project.name).sort();
  return { visit, stage, kept, addresses, replaced, fetched, settle, room, loaded };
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

test("a step back and a step forward are known by name, and a new step takes the place of those ahead", () => {
  const { visit, addresses } = arrange();
  visit.start("");
  const around = (): (string | undefined)[] => [visit.back, visit.focus?.name, visit.forward];
  visit.open("github.com/someone/pump");
  assert.deepEqual(around(), [undefined, "pump", undefined]);
  visit.open("github.com/someone/valve");
  visit.open("github.com/someone/motor");
  assert.deepEqual(around(), ["valve", "motor", undefined]);
  visit.arrive(addresses[1]!, 2);
  assert.deepEqual(around(), ["pump", "valve", "motor"]);
  visit.arrive(addresses[0]!, 1);
  assert.deepEqual(around(), [undefined, "pump", "valve"]);
  visit.open("github.com/someone/gauge");
  assert.deepEqual(around(), ["pump", "gauge", undefined]);
  visit.clear();
  assert.deepEqual(around(), ["gauge", undefined, undefined]);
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

function file(name: string, links: string[], repository?: string): string {
  const named = links.map((one) => `  - {name: ${one}, repository: "https://github.com/someone/${one}"}\n`).join("");
  return `project:\n  name: ${name}\n  description: A project.\n`
    + `${repository ? `  repository: ${repository}\n` : ""}dependencies:\n${named}`;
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

test("what is wrong with a file is said, and nothing changes", () => {
  const run = arrange();
  assert.match(run.visit.give("nothing: here") ?? "", /name and a description/);
  assert.deepEqual([run.room(), run.addresses], [[], []]);
});

/** A row of projects that each name the next, longer than an agent goes from what was opened. */
const ROW = { one: ["two"], two: ["three"], three: ["four"], four: ["five"], five: ["six"], six: ["seven"], seven: ["eight"], eight: [] };

test("a later visit finds everything that was loaded, and what was taken out stays out", async () => {
  const run = arrange({ ...ROW, plant: ["pump"], pump: [] });
  run.visit.open("github.com/someone/plant");
  run.visit.open("github.com/someone/one");
  await run.settle();
  run.visit.look(raw("four"));
  await run.settle();
  run.visit.remove(raw("pump"));
  run.visit.look(raw("seven"));
  await run.settle();
  run.visit.look(raw("one"));
  run.visit.keep();
  assert.deepEqual(run.loaded(), ["eight", "five", "four", "one", "plant", "seven", "six", "three", "two"]);
  for (const hash of ["", run.addresses.at(-1)!]) {
    const later = arrange({ ...ROW, plant: ["pump"], pump: [] }, new Map(run.kept));
    later.visit.start(hash);
    assert.deepEqual(later.loaded().length, 9);
    await later.settle();
    assert.deepEqual([later.room(), later.visit.focus?.name], [run.room(), "one"]);
    assert.deepEqual(later.addresses, []);
  }
});

test("a file is there on a later visit, until it is taken out", async () => {
  const run = arrange({ pump: [] });
  run.visit.give(file("sketch", ["pump"]));
  await run.settle();
  const later = arrange({ pump: [] }, run.kept);
  later.visit.start("");
  await later.settle();
  assert.deepEqual([later.room(), later.visit.focus?.name], [["pump", "sketch"], "sketch"]);
  later.visit.clear();
  later.visit.keep();
  assert.ok([...run.kept.values()].every((text) => !text.includes("sketch")));
  const last = arrange({}, run.kept);
  last.visit.start("");
  assert.deepEqual(last.room(), []);
});

test("a link that somebody sent comes before what was kept", async () => {
  const run = arrange();
  run.visit.open("github.com/someone/pump");
  run.visit.keep();
  const other = arrange();
  other.visit.open("github.com/someone/valve");
  const later = arrange({}, run.kept);
  later.visit.start(other.addresses[0]!);
  assert.deepEqual(later.room(), ["valve"]);
});

test("a link may name repositories in words, and they come before what was kept", async () => {
  const run = arrange();
  run.visit.open("github.com/someone/pump");
  run.visit.keep();
  const later = arrange({ plant: ["valve"] }, run.kept);
  assert.equal(later.visit.start("", ["someone/plant", "https://github.com/someone/gauge"]), true);
  await later.settle();
  assert.deepEqual([later.room(), later.visit.focus?.name], [["gauge", "plant", "valve"], "plant"]);
  assert.deepEqual([later.addresses, later.replaced.length], [[], 1]);
  const other = arrange({ plant: ["valve"] });
  other.visit.start(later.replaced[0]!);
  await other.settle();
  assert.deepEqual(other.room(), later.room());
});

test("a link that names no repository says so, and what was kept is there", () => {
  const run = arrange();
  run.visit.open("github.com/someone/pump");
  run.visit.keep();
  const later = arrange({}, run.kept);
  assert.equal(later.visit.start("", ["javascript:alert(1)"]), false);
  assert.deepEqual([later.room(), later.replaced], [["pump"], []]);
});

test("what hangs stays where it is while others are found, also on a later visit", async () => {
  const run = arrange(ROW);
  run.visit.open("github.com/someone/one");
  await run.settle();
  run.visit.look(raw("four"));
  await run.settle();
  run.visit.keep();
  for (const begin of [(visit: Visit) => visit.open("github.com/someone/one"), (visit: Visit) => visit.start("")]) {
    const later = arrange(ROW, new Map(run.kept));
    begin(later.visit);
    const places = new Map<string, string>();
    for (let round = 0; round < 60; round++) {
      for (let step = 0; step < 4; step++) later.stage.step(0.1);
      for (const { project, centre } of later.stage.sheets({ x: 0, y: 0, z: 9 })) {
        const place = `${centre.x} ${centre.z}`;
        assert.equal(places.get(project.id) ?? place, place, project.name);
        places.set(project.id, place);
      }
      await turn();
    }
    assert.ok(places.size >= 4);
  }
});

test("what was kept and cannot be understood is left alone", () => {
  for (const text of ["", "{", "null", "[1, 2]", '["", "#open=javascript:alert(1)"]', '["a: b: c"]']) {
    const run = arrange({}, new Map([["view", text], ["files", text]]));
    run.visit.start("");
    assert.deepEqual(run.room(), [], text);
  }
});
