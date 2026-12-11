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

/** The repository whose root holds this manifest. */
export function repositoryOf(manifest: string): string | undefined {
  const [, git, hub] = /^https:\/\/(?:raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/|bitbucket\.org\/([^/]+\/[^/]+)\/raw\/)/.exec(manifest) ?? [];
  return git !== undefined ? `https://github.com/${git}` : hub !== undefined ? `https://bitbucket.org/${hub}` : undefined;
}

/** Where a page may ask about a repository. */
export function askAbout(repository: string | undefined): string | undefined {
  const [, host, path] = /^https:\/\/(github\.com|bitbucket\.org)\/([^/]+\/[^/]+)$/.exec(repository ?? "") ?? [];
  if (path === undefined) return undefined;
  return host === "github.com" ? `https://api.github.com/repos/${path}` : `https://api.bitbucket.org/2.0/repositories/${path}`;
}

/** What a person types: a URL with or without its scheme, a git address, or GitHub's owner/name. */
export function addressTyped(text: string): Address | undefined {
  const typed = text.trim();
  const git = /^(?:ssh:\/\/)?git@([\w.-]+)[:/](.+)$/.exec(typed);
  if (git) return addressOf(`https://${git[1]}/${git[2]}`);
  if (/^[\w-]+\/[\w.-]+$/.test(typed)) return addressOf(`https://github.com/${typed}`);
  return addressOf(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`);
}

/** A link to the visualiser's own page that opens the project with this manifest, if a link can. */
export function linkTo(page: string, manifest: string | undefined): string | undefined {
  if (manifest === undefined) return undefined;
  // The shortest way to write it that leads back to the same manifest.
  const home = repositoryOf(manifest);
  const asked = [home?.replace("https://github.com/", ""), home, manifest].find((one) => one !== undefined && addressTyped(one)?.manifest === manifest);
  return asked === undefined ? undefined : `${page}?repo=${encodeURIComponent(asked).replaceAll("%2F", "/").replaceAll("%3A", ":")}`;
}
