// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Inversion of control: only the root (main.ts) and the adapters name the outside or build a component.

import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";

const OUTSIDE = /\b(fetch\s*\(|XMLHttpRequest|document\.(?!errors|toJS)|window|globalThis|localStorage|location\.|history\.|navigator|performance|Date\b|Math\.random|setTimeout|setInterval|requestAnimationFrame|process\.|node:)/;
const BUILT = /\bnew (?!Map\b|Set\b|URL\b|URLSearchParams\b|Error\b)/;
const HELD = /^(?:export )?let |^\s*static (?!readonly )/m;
const bare = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");

test("the parts name nothing outside, build no component and hold no global state", () => {
  const files = globSync("src/**/*.ts", { cwd: new URL("..", import.meta.url) })
    .filter((file) => file !== "src/main.ts" && !file.startsWith("src/adapters/"));
  assert.ok(files.length >= 7);
  for (const file of files) {
    const text = bare(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
    for (const rule of [OUTSIDE, BUILT, HELD]) assert.equal(rule.exec(text)?.[0], undefined, file);
  }
});

test("the check sees what it forbids", () => {
  for (const line of ["await fetch(url)", "Date.now()", "document.body", "import fs from 'node:fs'"]) assert.match(line, OUTSIDE);
  assert.match("new Graph()", BUILT);
  assert.match("let shared = 1", HELD);
});
