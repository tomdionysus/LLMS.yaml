// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What a person is looking at, as the part of the page's address after the "#".

import { webLink } from "./address.ts";

/** What begins the id of a project from a file that gives no address. Only the page that was given the file knows it. */
export const LOCAL = "file:";

export interface View {
  /** The manifests the person opened. */
  opened: string[];
  /** The manifests the person took out. */
  removed: string[];
  focus?: string;
}

export function writeView(view: View): string {
  const fields = new URLSearchParams([
    ...view.opened.map((url) => ["open", url]), ...view.removed.map((url) => ["without", url]),
  ]);
  if (view.focus !== undefined) fields.set("focus", view.focus);
  return `#${fields}`;
}

/** Reads an address, which a stranger may have written. Only https URLs are ever fetched. */
export function readView(hash: string): View {
  const fields = new URLSearchParams(hash.replace(/^#/, ""));
  const urls = (name: string): string[] => [...new Set(fields.getAll(name).filter((url) => webLink(url) !== undefined || url.startsWith(LOCAL)))];
  const focus = fields.get("focus");
  return { opened: urls("open"), removed: urls("without"), ...(focus === null ? {} : { focus }) };
}
