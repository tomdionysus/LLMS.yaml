// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Fetches over the web, with no cookies and no referrer, and stops reading at the limit.

import type { Fetched, Fetcher } from "../ports.ts";

export class WebFetcher implements Fetcher {
  readonly #patience: number;

  /** `patience` is the longest that one fetch may take, in milliseconds. */
  constructor(patience: number) {
    this.#patience = patience;
  }

  async get(url: string, limit: number): Promise<Fetched> {
    let response: Response | undefined;
    try {
      response = await this.#ask(url);
      if (response.status === 404 || response.status === 410) {
        await response.body?.cancel();
        return { kind: "absent" };
      }
      if (response.status === 401 || response.status === 403) {
        await response.body?.cancel();
        return { kind: "blocked" };
      }
      if (!response.ok) {
        await response.body?.cancel();
        return { kind: "failed", reason: `The server answered ${response.status}.` };
      }
      const parts = await this.#take(response, limit);
      if (!parts) return { kind: "too-large" };
      const bytes = await new Blob(parts).arrayBuffer();
      try {
        return { kind: "text", text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
      } catch {
        return { kind: "failed", reason: "It is not UTF-8 text." };
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "TimeoutError") return { kind: "failed", reason: "The server took too long." };
      if (response) return { kind: "failed", reason: "The answer broke off." };
      return await this.#answers(url) ? { kind: "blocked" } : { kind: "failed", reason: "It could not be reached." };
    }
  }

  async picture(url: string, limit: number): Promise<string | undefined> {
    try {
      const response = await this.#ask(url);
      const type = /^image\/[\w.+-]+/.exec(response.headers.get("content-type") ?? "")?.[0];
      const parts = response.ok && type !== undefined ? await this.#take(response, limit) : void await response.body?.cancel();
      if (!parts) return undefined;
      const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
      let binary = "";
      for (let at = 0; at < bytes.length; at += 8192) binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
      return `data:${type};base64,${btoa(binary)}`;
    } catch {
      return undefined;
    }
  }

  #ask(url: string, mode: RequestMode = "cors"): Promise<Response> {
    return fetch(url, { mode, credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(this.#patience) });
  }

  /**
   * Whether anything answers there. A browser does not say whether a site refused the page or was not
   * there at all, but it will ask again for an answer that nobody may read.
   */
  async #answers(url: string): Promise<boolean> {
    try {
      await (await this.#ask(url, "no-cors")).body?.cancel();
      return true;
    } catch {
      return false;
    }
  }

  async #take(response: Response, limit: number): Promise<Uint8Array<ArrayBuffer>[] | undefined> {
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let bytes = 0;
    for await (const part of response.body ?? []) {
      bytes += part.byteLength;
      if (bytes > limit) return undefined;
      parts.push(part);
    }
    return parts;
  }
}
