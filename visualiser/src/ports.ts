// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What the visualiser needs from outside itself.

export type Fetched =
  | { kind: "text"; text: string }
  | { kind: "absent" }
  | { kind: "too-large" }
  | { kind: "failed"; reason: string };

/** Gets a text of at most `limit` bytes. It answers every failure and never rejects. */
export interface Fetcher {
  get(url: string, limit: number): Promise<Fetched>;
}

/** The part of the page's address after the "#". A new one can be gone back from. */
export interface Addresses {
  push(hash: string): void;
}
