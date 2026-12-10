// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Where a project's manifest is, worked out from what a person or a manifest gives.

export interface Address {
  manifest: string;
  repository?: string;
}

/** The URL if it is an absolute https one without credentials, as a page may show or follow it. */
export function webLink(text: string | undefined): string | undefined {
  if (text === undefined || !URL.canParse(text)) return undefined;
  const url = new URL(text);
  return url.protocol === "https:" && url.username === "" && url.password === "" ? text : undefined;
}

/** A repository's URL, or that of a manifest, as a manifest gives it. */
export function addressOf(link: string): Address | undefined {
  if (webLink(link) === undefined) return undefined;
  const url = new URL(link);
  const parts = url.pathname.split("/").filter((part) => part !== "");
  const [owner, name] = parts;
  const repository = name?.replace(/\.git$/, "");
  if (owner && repository && (url.hostname === "github.com" || url.hostname === "www.github.com")) {
    const at = parts[2] === "blob" && parts.at(-1) === "LLMS.yaml" ? parts.slice(3).join("/") : "HEAD/LLMS.yaml";
    return {
      manifest: `https://raw.githubusercontent.com/${owner}/${repository}/${at}`,
      repository: `https://github.com/${owner}/${repository}`,
    };
  }
  if (parts.at(-1) === "LLMS.yaml") return { manifest: link };
  if (owner && repository && url.hostname === "bitbucket.org") {
    return {
      manifest: `https://bitbucket.org/${owner}/${repository}/raw/HEAD/LLMS.yaml`,
      repository: `https://bitbucket.org/${owner}/${repository}`,
    };
  }
  return undefined;
}

/** What a person types: a URL with or without its scheme, a git address, or GitHub's owner/name. */
export function addressTyped(text: string): Address | undefined {
  const typed = text.trim();
  const git = /^(?:ssh:\/\/)?git@([\w.-]+)[:/](.+)$/.exec(typed);
  if (git) return addressOf(`https://${git[1]}/${git[2]}`);
  if (/^[\w-]+\/[\w.-]+$/.test(typed)) return addressOf(`https://github.com/${typed}`);
  return addressOf(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`);
}
