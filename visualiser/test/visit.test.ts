// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { Crawler } from "../src/crawl.ts";
import { Graph } from "../src/graph.ts";
import { Layout } from "../src/layout.ts";
import { Stage } from "../src/stage.ts";
import { Visit } from "../src/visit.ts";

function arrange(): { visit: Visit; addresses: string[]; fetched: string[] } {
  const graph = new Graph();
  const stage = new Stage(graph, new Layout());
  const fetched: string[] = [];
  const fetcher = {
    get: (url: string) => {
      fetched.push(url);
      return Promise.resolve({ kind: "absent" } as const);
    },
  };
  const addresses: string[] = [];
  const crawler = new Crawler(fetcher, graph, stage, { parallel: 4, reach: 3 });
  return { visit: new Visit(graph, crawler, stage, { push: (hash) => addresses.push(hash) }), addresses, fetched };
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
