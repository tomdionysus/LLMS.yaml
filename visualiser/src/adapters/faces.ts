// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What is written on each panel, drawn once with a 2D canvas. Red is ink and green is the accent, so
// that one picture serves by day and by night.

import type { Project } from "../graph.ts";

const WIDE = 1216;
const HIGH = 768;
const EDGE = 56;
const FONT = '"Avenir Next", "Segoe UI Variable Display", "Segoe UI", Inter, "Helvetica Neue", Arial, sans-serif';
const FIXED = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

const ink = (amount: number): string => `rgb(${Math.round(amount * 255)} 0 0)`;
const accent = (amount: number): string => `rgb(0 ${Math.round(amount * 255)} 0)`;

export class Faces {
  readonly #gl: WebGL2RenderingContext;
  readonly #canvas: HTMLCanvasElement;
  readonly #pen: CanvasRenderingContext2D;
  readonly #made = new Map<string, { key: string; texture: WebGLTexture }>();

  constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement) {
    this.#gl = gl;
    this.#canvas = canvas;
    this.#canvas.width = WIDE;
    this.#canvas.height = HIGH;
    const pen = canvas.getContext("2d", { willReadFrequently: true });
    if (!pen) throw new Error("This page needs a 2D canvas.");
    this.#pen = pen;
  }

  of(project: Project): WebGLTexture {
    const made = this.#made.get(project.id);
    const key = `${project.state} ${project.name}`;
    if (made?.key === key) return made.texture;
    const pen = this.#pen;
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, WIDE, HIGH);
    if (project.state === "read") this.#clear(project);
    else this.#frosted(project);
    const gl = this.#gl;
    const texture = made?.texture ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, this.#canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fine = gl.getExtension("EXT_texture_filter_anisotropic");
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.#made.set(project.id, { key, texture });
    return texture;
  }

  #clear(project: Project): void {
    const manifest = project.manifest;
    if (!manifest) return;
    const pen = this.#pen;
    this.#write([manifest.kind, manifest.status].filter((one) => one !== undefined).join("  /  ").toUpperCase(), EDGE, 84, `600 25px ${FONT}`, accent(1), 4);
    if (manifest.stack) this.#write(manifest.stack.toUpperCase(), WIDE - EDGE, 84, `600 25px ${FONT}`, ink(0.5), 4, "right");
    this.#write(manifest.name, EDGE - 6, 214, this.#fit(manifest.name, 500, 136, WIDE - 2 * EDGE), ink(1), -2);
    const lines = this.#wrap(manifest.description, `400 33px ${FONT}`, WIDE - 2 * EDGE, 3);
    lines.forEach((line, index) => this.#write(line, EDGE, 286 + index * 45, `400 33px ${FONT}`, ink(0.8), 0));
    pen.fillStyle = accent(0.55);
    pen.fillRect(EDGE, 424, WIDE - 2 * EDGE, 2);
    const half = (WIDE - 2 * EDGE - 48) / 2;
    this.#list("Interfaces", manifest.interfaces.map((one) => one.name), EDGE, half);
    this.#list("Standards", manifest.standards.map((one) => one.identifier ?? one.name), EDGE + half + 48, half);
  }

  #list(title: string, names: string[], x: number, width: number): void {
    this.#write(title.toUpperCase(), x, 472, `600 21px ${FONT}`, accent(0.9), 3);
    this.#write(String(names.length), x + width, 472, `500 23px ${FIXED}`, accent(0.9), 0, "right");
    const columns = names.length > 7 ? 2 : 1;
    const column = (width - (columns - 1) * 24) / columns;
    const room = 7 * columns;
    const shown = names.length > room ? names.slice(0, room - 1) : names;
    const rest = names.length - shown.length;
    [...shown, ...(rest > 0 ? [`and ${rest} more`] : [])].forEach((name, index) => {
      const [left, line] = [x + Math.floor(index / 7) * (column + 24), index % 7];
      const text = this.#wrap(name, `400 20px ${FIXED}`, column, 1)[0] ?? "";
      this.#write(text, left, 512 + line * 33, `400 20px ${FIXED}`, ink(index < shown.length ? 0.66 : 0.4), 0);
    });
  }

  #frosted(project: Project): void {
    const words = {
      named: project.address === undefined ? "" : "Not read yet", reading: "Reading", absent: "No LLMS.yaml",
      invalid: "Its LLMS.yaml is not valid", failed: "Could not be read", read: "",
    }[project.state];
    const font = this.#fit(project.name, 500, 150, WIDE - 2 * EDGE);
    this.#write(project.name, WIDE / 2, words === "" ? HIGH / 2 + 46 : HIGH / 2 + 10, font, ink(0.95), -1, "center");
    this.#write(words.toUpperCase(), WIDE / 2, HIGH / 2 + 112, `600 40px ${FONT}`, accent(0.85), 6, "center");
  }

  #write(text: string, x: number, y: number, font: string, style: string, spacing: number, align: CanvasTextAlign = "left"): void {
    const pen = this.#pen;
    pen.font = font;
    pen.letterSpacing = `${spacing}px`;
    pen.textAlign = align;
    pen.fillStyle = style;
    pen.fillText(text, x, y);
  }

  #fit(text: string, weight: number, size: number, width: number): string {
    this.#pen.letterSpacing = "0px";
    this.#pen.font = `${weight} ${size}px ${FONT}`;
    const wide = this.#pen.measureText(text).width;
    return `${weight} ${Math.floor(Math.max(44, size * Math.min(1, width / wide)))}px ${FONT}`;
  }

  #wrap(text: string, font: string, width: number, most: number): string[] {
    const pen = this.#pen;
    pen.font = font;
    pen.letterSpacing = "0px";
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
      const longer = line === "" ? word : `${line} ${word}`;
      if (line !== "" && pen.measureText(longer).width > width) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    lines.push(line);
    const kept = lines.slice(0, most);
    let last = kept.at(-1) ?? "";
    if (lines.length > most || pen.measureText(last).width > width) {
      while (last !== "" && pen.measureText(`${last}...`).width > width) last = last.slice(0, -1);
      kept[kept.length - 1] = `${last.trimEnd()}...`;
    }
    return kept;
  }
}
