// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Fetches over the web, with no cookies and no referrer, and stops reading at the limit.

import type { Fetched, Fetcher } from "../ports.ts";

export class WebFetcher implements Fetcher {
  readonly #patience: number;

  /** `patience` is the longest that one fetch may take, in milliseconds. */
  constructor(patience: number) {
    this.#patience = patience;
  }

  async get(url: string, limit: number): Promise<Fetched> {
    try {
      const response = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(this.#patience),
      });
      if (response.status === 404 || response.status === 410) {
        await response.body?.cancel();
        return { kind: "absent" };
      }
      if (!response.ok) {
        await response.body?.cancel();
        return { kind: "failed", reason: `The server answered ${response.status}.` };
      }
      const decoder = new TextDecoder("utf-8", { fatal: true });
      let [text, bytes] = ["", 0];
      for await (const part of response.body ?? []) {
        bytes += part.byteLength;
        if (bytes > limit) return { kind: "too-large" };
        text += decoder.decode(part, { stream: true });
      }
      return { kind: "text", text: text + decoder.decode() };
    } catch (error) {
      const late = error instanceof DOMException && error.name === "TimeoutError";
      return { kind: "failed", reason: late ? "The server took too long." : "It could not be fetched from a page." };
    }
  }
}
