// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { WebFetcher } from "../src/adapters/web.ts";

test("the web fetcher tells each answer apart and stops at the limit", async () => {
  const server = createServer((request, response) => {
    if (request.url === "/slow") return;
    if (request.url === "/good") return void response.end("café");
    if (request.url === "/latin") return void response.end(Buffer.from([0x63, 0xe9, 0x0a]));
    if (request.url === "/endless") {
      const more = () => { while (response.write("a".repeat(1000))); };
      response.on("drain", more);
      return more();
    }
    response.statusCode = { "/broken": 500, "/shut": 403 }[request.url ?? ""] ?? 404;
    response.end("no");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const get = (path: string, limit = 5) =>
      new WebFetcher(300).get(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, limit);
    assert.deepEqual(await get("/good"), { kind: "text", text: "café" });
    assert.deepEqual(await get("/good", 4), { kind: "too-large" });
    assert.deepEqual(await get("/endless", 50_000), { kind: "too-large" });
    assert.deepEqual(await get("/none"), { kind: "absent" });
    assert.deepEqual(await get("/broken"), { kind: "failed", reason: "The server answered 500." });
    assert.deepEqual(await get("/shut"), { kind: "blocked" });
    assert.deepEqual(await new WebFetcher(300).get("http://127.0.0.1:1/", 5), { kind: "failed", reason: "It could not be reached." });
    assert.deepEqual(await get("/slow"), { kind: "failed", reason: "The server took too long." });
    assert.deepEqual(await get("/latin"), { kind: "failed", reason: "It is not UTF-8 text." });
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
