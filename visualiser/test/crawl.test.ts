// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as turn } from "node:timers/promises";
import { Crawler, type Errand } from "../src/crawl.ts";
import { Graph } from "../src/graph.ts";
import type { Fetched, Fetcher } from "../src/ports.ts";

const at = (name: string) => `https://example.org/${name}/LLMS.yaml`;

/** The text of a manifest. A link is "name" to give a manifest URL, or any YAML fields. */
function manifest(name: string, links: string[] = [], own?: string): string {
  const entries = links.map((link) => (link.includes(":") ? `  - {${link}}\n` : `  - {name: ${link}, manifest: "${at(link)}"}\n`));
  return `project:\n  name: ${name}\n  description: A project.\n${own ? `  manifest: ${own}\n` : ""}`
    + (entries.length > 0 ? `dependencies:\n${entries.join("")}` : "");
}

class FakeFetcher implements Fetcher {
  readonly asked: string[] = [];
  readonly files: Record<string, string | Fetched>;
  out = 0;
  most = 0;

  constructor(files: Record<string, string | Fetched>) {
    this.files = files;
  }

  async get(url: string): Promise<Fetched> {
    this.asked.push(url);
    this.out += 1;
    this.most = Math.max(this.most, this.out);
    await turn();
    this.out -= 1;
    const file = this.files[url];
    if (file === undefined) return { kind: "absent" };
    return typeof file === "string" ? { kind: "text", text: file } : file;
  }
}

function crawl(files: Record<string, string | Fetched>, limits = { parallel: 3, reach: 2 }) {
  const fetcher = new FakeFetcher(files);
  const graph = new Graph();
  const errands: string[] = [];
  const note = (word: string) => (errand: Errand) => void errands.push(`${word} ${errand.from ?? ""} ${errand.to}`);
  const witness = { departed: note("departed"), returning: () => Promise.resolve(), arrived: note("arrived") };
  const crawler = new Crawler(fetcher, graph, witness, limits);
  const settle = async () => {
    for (let quiet = 0; quiet < 5; quiet = fetcher.out === 0 ? quiet + 1 : 0) await turn();
  };
  const open = async (url: string) => {
    crawler.focus([graph.at(url, url).id]);
    await settle();
  };
  const edges = () => graph.edges().map((edge) => `${graph.project(edge.from)?.name}>${graph.project(edge.to)?.name}`).sort();
  const states = () => Object.fromEntries(graph.projects().map((project) => [project.name, project.state]));
  return { fetcher, graph, crawler, errands, open, settle, edges, states };
}

test("it reads outwards from the focus and stops at its reach", async () => {
  const run = crawl({ [at("A")]: manifest("A", ["B"]), [at("B")]: manifest("B", ["C"]), [at("C")]: manifest("C", ["D"]), [at("D")]: manifest("D", ["E"]) });
  await run.open(at("A"));
  assert.deepEqual(run.states(), { A: "read", B: "read", C: "read", D: "named" });
  await run.open(at("C"));
  assert.deepEqual(run.states(), { A: "read", B: "read", C: "read", D: "read", E: "absent" });
  assert.equal(new Set(run.fetcher.asked).size, run.fetcher.asked.length);
});

test("projects that name each other end, and share one node", async () => {
  const run = crawl({ [at("A")]: manifest("A", ["B", "C"]), [at("B")]: manifest("B", ["A", "C"]) });
  await run.open(at("A"));
  assert.deepEqual(run.edges(), ["A>B", "A>C", "B>A", "B>C"]);
  assert.equal(run.fetcher.asked.length, 3);
});

test("no more errands are out than the limit, and each is seen to leave and arrive", async () => {
  const names = ["B", "C", "D", "E", "F"];
  const run = crawl({ [at("A")]: manifest("A", names) }, { parallel: 2, reach: 1 });
  await run.open(at("A"));
  assert.equal(run.fetcher.most, 2);
  assert.equal(run.errands.length, 12);
  assert.ok(run.errands.includes(`departed ${at("A")} ${at("F")}`));
  assert.ok(run.errands.includes(`arrived ${at("A")} ${at("F")}`));
});

test("a repository stands for the manifest at its root, and a library meets at its URL", async () => {
  const raw = "https://raw.githubusercontent.com/stone/b/HEAD/LLMS.yaml";
  const library = 'name: TLS, url: "https://example.org/tls"';
  const run = crawl({
    [at("A")]: manifest("A", ['name: B, repository: "https://github.com/stone/b"', library, "name: Idea, kind: concept"]),
    [raw]: manifest("B", [library, "name: Idea, kind: concept"]),
  });
  await run.open(at("A"));
  assert.deepEqual(run.edges(), ["A>B", "A>Idea", "A>TLS", "B>Idea", "B>TLS"]);
  assert.equal(run.graph.projects().filter((project) => project.name === "TLS").length, 1);
  assert.equal(run.graph.projects().filter((project) => project.name === "Idea").length, 2);
  assert.deepEqual(run.fetcher.asked, [at("A"), raw]);
});

test("a manifest that moved is joined to its new place when that place agrees", async () => {
  const moved = manifest("B", ["C"], at("new"));
  const run = crawl({ [at("A")]: manifest("A", ["old", "new"]), [at("old")]: moved, [at("new")]: moved });
  await run.open(at("A"));
  assert.deepEqual(run.edges(), ["A>B", "B>C"]);
  assert.equal(run.graph.project(at("old"))?.id, at("new"));
});

test("a manifest cannot claim to be another project", async () => {
  const run = crawl({
    [at("A")]: manifest("A", ["liar", "honest"]),
    [at("liar")]: manifest("Liar", [], at("honest")),
    [at("honest")]: manifest("Honest", []),
  });
  await run.open(at("A"));
  assert.deepEqual(run.edges(), ["A>Honest", "A>Liar"]);
});

test("each way of failing is told apart, and only a failed fetch is tried again", async () => {
  const run = crawl({
    [at("A")]: manifest("A", ["B", "C", "D"]), [at("B")]: "project: [",
    [at("C")]: { kind: "too-large" }, [at("D")]: { kind: "failed", reason: "The server answered 500." },
  });
  await run.open(at("A"));
  assert.deepEqual(run.states(), { A: "read", B: "invalid", C: "invalid", D: "failed" });
  run.fetcher.files[at("D")] = manifest("D");
  for (const project of run.graph.projects()) run.crawler.retry(project);
  await run.settle();
  assert.deepEqual(run.states(), { A: "read", B: "invalid", C: "invalid", D: "read" });
  assert.equal(run.fetcher.asked.length, 5);
});
