// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Keeps texts in the browser's own storage, which other pages of the same site share.

import type { Store } from "../ports.ts";

export class BrowserStore implements Store {
  /** Asked for each time, as a browser that forbids storage throws when it is named. */
  readonly #storage: () => Storage;
  readonly #prefix: string;

  constructor(storage: () => Storage, prefix: string) {
    this.#storage = storage;
    this.#prefix = prefix;
  }

  read(name: string): string | undefined {
    try {
      return this.#storage().getItem(this.#prefix + name) ?? undefined;
    } catch {
      return undefined;
    }
  }

  write(name: string, text: string): void {
    try {
      // What was there goes first, so that nothing out of date is left if the new text does not fit.
      this.#storage().removeItem(this.#prefix + name);
      this.#storage().setItem(this.#prefix + name, text);
    } catch {
      // The page works without it.
    }
  }
}
