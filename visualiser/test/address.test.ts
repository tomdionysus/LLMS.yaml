// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { test } from "node:test";
import { addressOf, addressTyped, linkTo, webLink } from "../src/address.ts";
import { readView, writeView } from "../src/view.ts";

const RAW = "https://raw.githubusercontent.com/stone/flint/HEAD/LLMS.yaml";

test("every usual way of writing a GitHub repository leads to one manifest", () => {
  for (const typed of [
    "stone/flint", " github.com/stone/flint ", "https://github.com/stone/flint/", "https://github.com/stone/flint.git",
    "git@github.com:stone/flint.git", "ssh://git@github.com/stone/flint", "https://github.com/stone/flint/tree/main/docs",
  ]) assert.deepEqual(addressTyped(typed), { manifest: RAW, repository: "https://github.com/stone/flint" }, typed);
});

test("a manifest's own URL is kept, and GitHub's page for one becomes the file", () => {
  assert.equal(addressOf("https://example.org/a/LLMS.yaml")?.manifest, "https://example.org/a/LLMS.yaml");
  assert.equal(addressOf("https://github.com/stone/flint/blob/develop/LLMS.yaml")?.manifest, RAW.replace("HEAD", "develop"));
  assert.equal(addressOf("https://bitbucket.org/stone/flint")?.manifest, "https://bitbucket.org/stone/flint/raw/HEAD/LLMS.yaml");
});

test("what is not a place to look is refused", () => {
  for (const typed of ["", "flint", "https://example.org/flint", "http://github.com/a/b", "javascript:alert(1)", "https://github.com/stone"])
    assert.equal(addressTyped(typed), undefined, typed);
  for (const link of ["javascript:alert(1)", "http://example.org/", "https://a:b@example.org/", "/docs", undefined])
    assert.equal(webLink(link), undefined, link);
});

test("a link to a project is short, and opens the same manifest", () => {
  const page = "https://example.org/see/";
  assert.equal(linkTo(page, RAW), `${page}?repo=stone/flint`);
  assert.equal(linkTo(page, "https://bitbucket.org/stone/flint/raw/HEAD/LLMS.yaml"), `${page}?repo=https://bitbucket.org/stone/flint`);
  for (const manifest of [RAW, RAW.replace("HEAD", "develop"), "https://example.org/a/LLMS.yaml", "https://example.org/a%20b&c/LLMS.yaml"]) {
    const asked = new URL(linkTo(page, manifest)!).searchParams.getAll("repo");
    assert.deepEqual(asked.map((one) => addressTyped(one)?.manifest), [manifest]);
  }
  for (const manifest of [undefined, "file:flint", "https://example.org/flint"]) assert.equal(linkTo(page, manifest), undefined, manifest);
});

test("a view survives the page's address", () => {
  const view = { opened: [RAW, "https://example.org/a b/LLMS.yaml"], removed: ["https://example.org/c/LLMS.yaml"], focus: `${RAW}#Open SSL` };
  assert.deepEqual(readView(writeView(view)), view);
  assert.deepEqual(readView("#open=javascript:alert(1)&open=http://a.b/"), { opened: [], removed: [] });
  assert.deepEqual(readView(""), { opened: [], removed: [] });
});
