// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What the visualiser needs from outside itself.

export type Fetched =
  | { kind: "text"; text: string }
  | { kind: "absent" }
  | { kind: "too-large" }
  /** It is there, and its site does not let a page read it. */
  | { kind: "blocked" }
  | { kind: "failed"; reason: string };

/** Gets a text of at most `limit` bytes. It answers every failure and never rejects. */
export interface Fetcher {
  get(url: string, limit: number): Promise<Fetched>;
  /** Gets a picture as a data URL, or nothing. */
  picture(url: string, limit: number): Promise<string | undefined>;
}

/** The part of the page's address after the "#", each with the number of its step. A new one can be gone back from. */
export interface Addresses {
  push(hash: string, step: number): void;
  /** Takes the place of the whole of what came after the page's own path. */
  replace(hash: string, step: number): void;
}

/** Keeps texts from one visit to the next. What cannot be kept is lost, and nobody is told. */
export interface Store {
  read(name: string): string | undefined;
  write(name: string, text: string): void;
}
