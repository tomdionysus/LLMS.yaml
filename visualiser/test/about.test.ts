// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.

import assert from "node:assert/strict";
import { test } from "node:test";
import { readDescription, readPage, readReadme } from "../src/about.ts";

const BASE = "https://raw.githubusercontent.com/stone/mill/HEAD/README.md";
const read = (text: string) => readReadme(text, BASE, "Mill");

test("a README becomes plain blocks", () => {
  const { blocks } = read([
    "Mill", "====", "", "Grinds **corn** with [two](https://x.y) `stones`,", "and <b>snake_case_names</b> stay.", "",
    "- one", "  more", "* two", "```sh", "# not a heading", "```", "| a | b |", "|---|---|", "## Use ##",
  ].join("\n"));
  assert.deepEqual(blocks, [
    { kind: "heading", text: "Mill" },
    { kind: "text", text: "Grinds corn with two stones, and snake_case_names stay." },
    { kind: "item", text: "one more" }, { kind: "item", text: "two" },
    { kind: "code", text: "# not a heading" }, { kind: "code", text: "| a | b |\n|---|---|" },
    { kind: "heading", text: "Use" },
  ]);
});

test("its words are the first long paragraph that names the project, past the notices", () => {
  const notice = "Our documentation has moved to another address, at https://x.y/mill, so look there.";
  const words = "Mill is a program that grinds corn between two stones.";
  assert.equal(read(`# Mill\n\n${notice}\n\n${words}`).words, words);
  assert.equal(read(`# Mill\n\n${notice}`).words, notice);
  assert.equal(read("# Mill\n\nShort.").words, "");
});

test("its picture is the first that is not a badge, at an https address", () => {
  assert.equal(read("![ci](https://img.shields.io/x.svg) ![logo](art/mill.png)").picture, "https://raw.githubusercontent.com/stone/mill/HEAD/art/mill.png");
  assert.equal(read("![logo]\n\n![mill logo][Pic]\n\n[pic]: ./mill.svg").picture, "https://raw.githubusercontent.com/stone/mill/HEAD/mill.svg");
  assert.equal(read('<img width="3" src="https://github.com/stone/mill/blob/main/a.png">').picture, "https://raw.githubusercontent.com/stone/mill/main/a.png");
  for (const text of ["![a](http://x.y/a.png)", "![a](javascript:alert)", "![a][none]", "No picture."]) assert.equal(read(text).picture, undefined);
});

test("a page gives its description and its picture", () => {
  const page = `<meta content='Says "hello" &#38; more' property="og:description"><META NAME=description CONTENT="Other"><meta property="og:image" content="/a.png">`;
  assert.deepEqual(readPage(page, "https://x.y/z/"), { words: 'Says "hello" & more', blocks: [], picture: "https://x.y/a.png" });
  assert.deepEqual(readPage("<p>Nothing", "https://x.y/"), { words: "", blocks: [] });
});

test("a host's answer that gives no description is empty", () => {
  assert.equal(readDescription('{"description": " Grinds. "}').words, "Grinds.");
  for (const text of ['{"description": null}', "null", "{", "[]"]) assert.equal(readDescription(text).words, "");
});

test("a long README of open marks is read in a moment", { timeout: 2000 }, () => {
  for (const one of ["*", "[", "<", "`", "![", "**a ", "_a ", "<img ", "<!--"]) read(one.repeat(50_000));
});
