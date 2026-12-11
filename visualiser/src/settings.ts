// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// How a person likes the page, kept from one visit to the next.

import type { Store } from "./ports.ts";

/** Only what the person chose. The page has its own way for the rest, which may change. */
export interface Choices {
  night?: boolean | undefined;
  /** From -1, the closest, to 1. */
  distance?: number | undefined;
  reflections?: boolean | undefined;
  animations?: boolean | undefined;
}

const NAME = "settings";

export class Settings {
  readonly #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  /** Read each time, as another page of the same browser may have chosen since. */
  get chosen(): Choices {
    let kept: unknown;
    try {
      kept = JSON.parse(this.#store.read(NAME) ?? "{}");
    } catch {
      return {};
    }
    if (typeof kept !== "object" || kept === null) return {};
    const { night, distance, reflections, animations } = kept as Record<string, unknown>;
    return {
      ...(typeof night === "boolean" ? { night } : {}),
      ...(typeof distance === "number" && Math.abs(distance) <= 1 ? { distance } : {}),
      ...(typeof reflections === "boolean" ? { reflections } : {}),
      ...(typeof animations === "boolean" ? { animations } : {}),
    };
  }

  /** Keeps a choice beside the others. One that is undefined is taken back. */
  choose(choices: Choices): void {
    this.#store.write(NAME, JSON.stringify({ ...this.chosen, ...choices }));
  }
}
