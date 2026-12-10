// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What a person is looking at, as the part of the page's address after the "#".

import { webLink } from "./address.ts";

export interface View {
  /** The manifests the person opened. */
  opened: string[];
  focus?: string;
}

export function writeView(view: View): string {
  const fields = new URLSearchParams(view.opened.map((url) => ["open", url]));
  if (view.focus !== undefined) fields.set("focus", view.focus);
  return `#${fields}`;
}

/** Reads an address, which a stranger may have written. Only https URLs are opened. */
export function readView(hash: string): View {
  const fields = new URLSearchParams(hash.replace(/^#/, ""));
  const opened = [...new Set(fields.getAll("open").filter((url) => webLink(url) !== undefined))];
  const focus = fields.get("focus");
  return { opened, ...(focus === null ? {} : { focus }) };
}
