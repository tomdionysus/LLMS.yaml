// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// What is written on each panel, drawn once with a 2D canvas. Red is ink, green is the accent
// and blue is the alarm, so that one picture serves by day and by night.

import type { About } from "../about.ts";
import type { Project } from "../graph.ts";

const WIDE = 1216;
const HIGH = 768;
const EDGE = 56;
const FONT = '"Avenir Next", "Segoe UI Variable Display", "Segoe UI", Inter, "Helvetica Neue", Arial, sans-serif';
const FIXED = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** Where a picture goes on a panel, in pixels, and as parts of the panel: left, top, width and height. */
const ART = { x: EDGE, y: 452, wide: WIDE - 2 * EDGE, high: 264 };
export const FRAME = [ART.x / WIDE, ART.y / HIGH, ART.wide / WIDE, ART.high / HIGH] as const;

/** What is written on a panel, and the picture on it. */
export interface Face {
  texture: WebGLTexture;
  art?: WebGLTexture;
}

const ink = (amount: number): string => `rgb(${Math.round(amount * 255)} 0 0)`;
const accent = (amount: number): string => `rgb(0 ${Math.round(amount * 255)} 0)`;
const ALARM = "rgb(0 0 255)";

export class Faces {
  readonly #gl: WebGL2RenderingContext;
  readonly #canvas: HTMLCanvasElement;
  readonly #pen: CanvasRenderingContext2D;
  readonly #easel: HTMLCanvasElement;
  readonly #ready: () => void;
  readonly #made = new Map<string, Face & { key: string }>();
  readonly #pictures = new Map<string, HTMLImageElement>();

  /** Writes on one canvas and paints on the other. A picture takes a while to load, and then it is `ready`. */
  constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, easel: HTMLCanvasElement, ready: () => void) {
    this.#easel = easel;
    this.#easel.width = ART.wide;
    this.#easel.height = ART.high;
    this.#ready = ready;
    this.#gl = gl;
    this.#canvas = canvas;
    this.#canvas.width = WIDE;
    this.#canvas.height = HIGH;
    const pen = canvas.getContext("2d", { willReadFrequently: true });
    if (!pen) throw new Error("This page needs a 2D canvas.");
    this.#pen = pen;
  }

  of(project: Project, about: About | undefined): Face {
    const made = this.#made.get(project.id);
    const picture = about?.picture === undefined ? undefined : this.#picture(about.picture);
    const key = `${project.state} ${project.blocked} ${picture !== undefined} ${project.name} ${about?.words}`;
    if (made?.key === key) return made;
    const pen = this.#pen;
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, WIDE, HIGH);
    if (project.state === "read") this.#clear(project);
    else if (about?.words) this.#described(project, about, picture !== undefined);
    else this.#frosted(project);
    const gl = this.#gl;
    const texture = made?.texture ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, this.#canvas);
    this.#smooth();
    const art = picture && about?.words ? this.#paint(picture, made?.art) : undefined;
    const face = { key, texture, ...(art ? { art } : {}) };
    this.#made.set(project.id, face);
    return face;
  }

  #smooth(): void {
    const gl = this.#gl;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fine = gl.getExtension("EXT_texture_filter_anisotropic");
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  /** The picture, once it has loaded. It is a data URL, so it fetches nothing and runs nothing. */
  #picture(source: string): HTMLImageElement | undefined {
    let picture = this.#pictures.get(source);
    if (!picture) {
      picture = new Image();
      picture.onload = this.#ready;
      picture.src = source;
      this.#pictures.set(source, picture);
    }
    return picture.complete && picture.naturalWidth > 0 ? picture : undefined;
  }

  /** Paints it on a light card, since most are made for a white page. */
  #paint(picture: HTMLImageElement, texture: WebGLTexture = this.#gl.createTexture()): WebGLTexture | undefined {
    const [gl, pen] = [this.#gl, this.#easel.getContext("2d")];
    if (!pen) return undefined;
    const pad = 18;
    const scale = Math.min((ART.wide - 2 * pad) / picture.naturalWidth, (ART.high - 2 * pad) / picture.naturalHeight, 3);
    const [wide, high] = [picture.naturalWidth * scale, picture.naturalHeight * scale];
    pen.clearRect(0, 0, ART.wide, ART.high);
    pen.fillStyle = "#f2f0ea";
    pen.beginPath();
    pen.roundRect(1, 1, wide + 2 * pad - 2, high + 2 * pad - 2, 14);
    pen.fill();
    pen.drawImage(picture, pad, pad, wide, high);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, this.#easel);
    } catch {
      return undefined; // Some browsers do not give back a canvas that certain SVGs were drawn on.
    } finally {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    this.#smooth();
    return texture;
  }

  #clear(project: Project): void {
    const manifest = project.manifest;
    if (!manifest) return;
    const pen = this.#pen;
    this.#write([manifest.kind?.toUpperCase(), manifest.status?.toUpperCase(), manifest.version].filter((one) => one !== undefined).join("  /  "), EDGE, 84, `600 25px ${FONT}`, accent(1), 4);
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

  #described(project: Project, about: About, pictured: boolean): void {
    this.#write("NO LLMS.YAML", EDGE, 84, `600 27px ${FONT}`, accent(1), 4);
    if (project.blocked) this.#write("BLOCKED", EDGE + this.#pen.measureText("NO LLMS.YAML").width + 32, 86, `700 40px ${FONT}`, ALARM, 4);
    this.#write(project.name, EDGE - 6, 214, this.#fit(project.name, 500, 136, WIDE - 2 * EDGE), ink(1), -2);
    const font = `400 38px ${FONT}`;
    this.#wrap(about.words, font, WIDE - 2 * EDGE, pictured ? 3 : 8)
      .forEach((line, index) => this.#write(line, EDGE, 292 + index * 52, font, ink(0.85), 0));
    this.#write(`From ${about.source}`, WIDE - EDGE, 84, `500 27px ${FONT}`, ink(0.55), 0, "right");
  }

  #frosted(project: Project): void {
    const words = {
      named: project.address === undefined ? "" : "Not read yet", reading: "Reading", absent: "No LLMS.yaml",
      invalid: "Its LLMS.yaml is not valid", failed: "Could not be read", read: "",
    }[project.state];
    const font = this.#fit(project.name, 500, 150, WIDE - 2 * EDGE);
    this.#write(project.name, WIDE / 2, words === "" ? HIGH / 2 + 46 : HIGH / 2 + 10, font, ink(0.95), -1, "center");
    this.#write(words.toUpperCase(), WIDE / 2, HIGH / 2 + 112, `600 40px ${FONT}`, accent(0.85), 6, "center");
    if (project.blocked) this.#write("BLOCKED", WIDE / 2, HIGH / 2 + 196, `700 64px ${FONT}`, ALARM, 6, "center");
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
