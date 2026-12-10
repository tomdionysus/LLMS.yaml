// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Reads a manifest. It is a stranger's text: what is malformed is left out, and nothing is trusted.

import { parseDocument } from "yaml";

export const MAXIMUM_BYTES = 1_000_000;

export interface Link {
  name: string;
  kind: "dependency" | "stack";
  relationship?: string;
  description?: string;
  version?: string;
  repository?: string;
  url?: string;
  manifest?: string;
  /** The interfaces of the other project that this one uses. */
  uses: string[];
}

export interface Manifest {
  name: string;
  description: string;
  purpose?: string;
  kind?: string;
  status?: string;
  version?: string;
  /** The release the whole manifest was last compared with. */
  checked?: string;
  repository?: string;
  homepage?: string;
  manifest?: string;
  stack?: string;
  interfaces: { name: string; kind?: string; direction?: string; description?: string }[];
  standards: { name: string; identifier?: string; url?: string; relationship?: string }[];
  links: Link[];
}

export type Reading = { ok: true; manifest: Manifest } | { ok: false; problem: string };

function field(from: unknown, name: string): unknown {
  if (typeof from !== "object" || from === null || !Object.hasOwn(from, name)) return undefined;
  return (from as Record<string, unknown>)[name];
}

function texts<Name extends string>(from: unknown, ...names: Name[]): { [Key in Name]?: string } {
  const found: { [Key in Name]?: string } = {};
  for (const name of names) {
    const value = field(from, name);
    if (typeof value === "string" && value.trim() !== "") found[name] = value.trim();
  }
  return found;
}

function named(from: unknown, list: string): { name: string; entry: unknown }[] {
  const entries = field(from, list);
  if (!Array.isArray(entries)) return [];
  return entries.flatMap((entry: unknown) => {
    const { name } = texts(entry, "name");
    return name === undefined ? [] : [{ name, entry }];
  });
}

function linksOf(root: unknown): Link[] {
  const interfaces = named(root, "interfaces");
  const link = (kind: Link["kind"]) => (item: { name: string; entry: unknown }): Link => ({
    name: item.name,
    kind,
    ...texts(item.entry, "relationship", "description", "version", "repository", "url", "manifest"),
    uses: kind === "stack" ? [] : interfaces.flatMap((one) => {
      const provider = texts(field(one.entry, "provided_by"), "project", "interface");
      return provider.project === item.name ? [provider.interface ?? one.name] : [];
    }),
  });
  return [
    ...named(root, "dependencies").map(link("dependency")),
    ...named(field(root, "stack"), "projects").map(link("stack")),
  ];
}

export function readManifest(text: string): Reading {
  let root: unknown;
  try {
    const document = parseDocument(text, { version: "1.2", schema: "core", logLevel: "silent" });
    const error = document.errors[0];
    if (error) return { ok: false, problem: `It is not valid YAML: ${error.message.split("\n")[0]?.replace(/:$/, ".")}` };
    root = document.toJS({ maxAliasCount: 0 });
  } catch {
    return { ok: false, problem: "It uses YAML that a manifest may not use." };
  }
  const project = field(root, "project");
  const { name, description } = texts(project, "name", "description");
  if (name === undefined || description === undefined) {
    return { ok: false, problem: "It does not give the project a name and a description." };
  }
  const stack = texts(field(root, "stack"), "name").name;
  const checked = texts(project, "checked_against").checked_against;
  return {
    ok: true,
    manifest: {
      name,
      description,
      ...texts(project, "purpose", "kind", "status", "version", "repository", "homepage", "manifest"),
      ...(checked === undefined ? {} : { checked }),
      ...(stack === undefined ? {} : { stack }),
      interfaces: named(root, "interfaces").map((one) => ({
        name: one.name, ...texts(one.entry, "kind", "direction", "description"),
      })),
      standards: named(root, "standards").map((one) => ({
        name: one.name, ...texts(one.entry, "identifier", "url", "relationship"),
      })),
      links: linksOf(root),
    },
  };
}
