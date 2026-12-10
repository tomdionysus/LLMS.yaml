// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What can be said of a project that has no manifest: from its README, its repository or its page.
// All of it is a stranger's, and is kept as plain text.

import { webLink } from "./address.ts";

export interface Block {
  kind: "heading" | "text" | "item" | "code";
  text: string;
}

export interface About {
  /** Where the words come from, as it is shown. */
  source: string;
  words: string;
  /** The whole README. */
  blocks: Block[];
  /** A picture as a data URL. */
  picture?: string;
}

/** What a text says, and where the picture is that it gives. */
export interface Found {
  words: string;
  blocks: Block[];
  picture?: string;
}

const BADGE = /badge|shields\.io|\/workflows\/|codecov|coveralls|codedocs|circleci|travis-ci|appveyor|\/status\b|goreportcard|sponsor/i;
/** The most of a README that is read, in characters and in blocks. What follows it is at its repository. */
const LONGEST = 200_000;
const MOST = 400;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "-", ndash: "-", copy: "(c)" };

const decode = (text: string): string => text.replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(\w+));/gi, (all, tens?: string, hex?: string, name?: string) => {
  if (name !== undefined) return ENTITIES[name.toLowerCase()] ?? all;
  const code = tens === undefined ? parseInt(hex ?? "", 16) : Number(tens);
  return code > 31 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
});

/** A picture's https URL. GitHub's pages about a file do not give the file, so they are changed for it. */
function pictureAt(link: string, base: string): string | undefined {
  if (!URL.canParse(link, base)) return undefined;
  const url = new URL(link, base).href.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\//, "https://raw.githubusercontent.com/$1/");
  return BADGE.test(url) ? undefined : webLink(url);
}

/** The text without its comments. One that never ends is left in. */
function uncommented(text: string): string {
  let kept = "";
  for (let at = 0; ;) {
    const start = text.indexOf("<!--", at);
    const end = start < 0 ? -1 : text.indexOf("-->", start + 4);
    if (end < 0) return kept + text.slice(at);
    kept += text.slice(at, start);
    at = end + 3;
  }
}

/** Markdown without its marks. Each pattern looks only so far, so that no text can make it slow. */
function plain(text: string): string {
  return decode(text
    .replace(/!\[[^\]]{0,300}\](?:\([^)]{0,900}\)|\[[^\]]{0,300}\])/g, "")
    .replace(/\[([^\]]{0,300})\](?:\([^)]{0,900}\)|\[[^\]]{0,300}\])/g, "$1")
    .replace(/<(https?:[^>]{0,900})>/g, "$1")
    .replace(/<\/?[a-z][^>]{0,900}>/gi, "")
    .replace(/(\*\*|__|~~)(?=\S)(.{0,300}?\S)\1/g, "$2")
    .replace(/(?<![\w*])([*_])(?=\S)([^*_]{0,300}\S)\1(?![\w*])/g, "$2")
    .replace(/`+([^`]{0,300})`+/g, "$1")
    .replace(/\\([!-/:-@[-`{-~])/g, "$1"))
    .replace(/\s+/g, " ").trim();
}

export function readReadme(readme: string, base: string, name: string): Found {
  const targets = new Map<string, string>();
  const text = uncommented(readme.slice(0, LONGEST).replace(/\r\n?/g, "\n"))
    .replace(/^ {0,3}\[([^\]\n]+)\]:[ \t]*<?(\S{1,900}?)>?(?:[ \t]+["'(].*)?$/gm, (_, label: string, target: string) => {
      targets.set(label.toLowerCase(), target);
      return "";
    });

  const blocks: Block[] = [];
  let [held, kind]: [string[], Block["kind"]] = [[], "text"];
  let fence: string | undefined;
  const end = (): void => {
    const words = kind === "code" ? held.join("\n").trimEnd() : plain(held.join(" "));
    if (words !== "") blocks.push({ kind, text: words });
    [held, kind] = [[], "text"];
  };
  for (const line of text.split("\n")) {
    if (blocks.length >= MOST) break;
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence !== undefined) {
      if (mark?.startsWith(fence)) {
        end();
        fence = undefined;
      } else held.push(line);
      continue;
    }
    const heading = /^ {0,3}#{1,6}\s+(.*)$/.exec(line)?.[1]?.trimEnd().replace(/\s#+$/, "");
    const item = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line)?.[1];
    if (mark !== undefined) {
      end();
      [fence, kind] = [mark, "code"];
    } else if (/^ {0,3}(=+|-+)\s*$/.test(line) && held.length > 0 && kind === "text") {
      kind = "heading";
      end();
    } else if (line.trim() === "" || /^ {0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) end();
    else if (heading !== undefined) {
      end();
      [held, kind] = [[heading], "heading"];
      end();
    } else if (/^\s*\|.*\|\s*$/.test(line)) {
      if (kind !== "code") end();
      kind = "code";
      held.push(line.trim());
    } else if (item !== undefined) {
      end();
      [held, kind] = [[item], "item"];
    } else {
      if (kind === "code") end();
      held.push(line.replace(/^\s*>\s?/, "").trim());
    }
  }
  end();

  // The paragraph that says what it is most often names it. Notices often come before it.
  const long = blocks.slice(0, 40).filter((block) => block.kind === "text" && block.text.length >= 40);
  const named = long.find((block) => block.text.replace(/https?:\S+/g, "").toLowerCase().includes(name.toLowerCase()));
  const pictures = [...text.matchAll(/!\[([^\]]{0,300})\](?:\(\s{0,9}<?([^\s)>]{1,900})[^)]{0,300}\)|\[([^\]]{0,300})\])|<img\b[^>]{0,900}?\bsrc\s{0,9}=\s{0,9}["']?([^"'\s>]{1,900})/gi)]
    .flatMap(([, label = "", link, label2, source]) => pictureAt(link ?? source ?? targets.get((label2 || label).toLowerCase()) ?? "", base) ?? [])
    .filter((url) => url !== base);
  return { words: (named ?? long[0])?.text ?? "", blocks, ...(pictures[0] === undefined ? {} : { picture: pictures[0] }) };
}

/** What a web page says of itself in its head. */
export function readPage(html: string, base: string): Found {
  const said = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]{0,3000}>/gi)) {
    const values = new Map([...tag.matchAll(/([\w:-]{1,40})\s{0,9}=\s{0,9}(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
      .map(([, name = "", ...held]) => [name.toLowerCase(), held.find((one) => one !== undefined) ?? ""]));
    const [key, content] = [(values.get("property") ?? values.get("name"))?.toLowerCase(), values.get("content")];
    if (key !== undefined && content !== undefined && !said.has(key)) said.set(key, decode(content).trim());
  }
  const link = said.get("og:image") || said.get("twitter:image");
  const picture = link ? pictureAt(link, base) : undefined;
  return { words: said.get("og:description") || said.get("description") || "", blocks: [], ...(picture === undefined ? {} : { picture }) };
}

/** The description in what GitHub or Bitbucket answers about a repository. */
export function readDescription(json: string): Found {
  try {
    const { description } = (JSON.parse(json) ?? {}) as { description?: unknown };
    return { words: typeof description === "string" ? description.trim() : "", blocks: [] };
  } catch {
    return { words: "", blocks: [] };
  }
}
