// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Draws the room and what hangs in it, the farthest first, with WebGL 2.

import type { Point } from "../layout.ts";
import { tint, type Colour, type Look } from "../look.ts";
import type { Agent, Sheet, Thread } from "../stage.ts";
import { FRAME, type Face, type Faces } from "./faces.ts";
import { AGENT, GLASS, ROOM, THREAD } from "./shaders.ts";

/** What the picture needs to know of the camera. */
export interface Eye {
  matrix: Float32Array;
  eye: Point;
  forward: Point;
  right: Point;
  up: Point;
  fov: number;
  distance: number;
}

export interface Room {
  sheets: Sheet[];
  threads: Thread[];
  agents: Agent[];
  look: Look;
  ground: number;
  /** How far apart the panels hang. What is far is fainter, by this measure. */
  spread: number;
  /** How much of the panels the floor gives back, from 0 to 1. */
  reflection: number;
  /** How far the lights on the lines have run towards the place of the next, from 0 to 1. */
  flow: number;
}

const PIECES = 40;

class Program {
  readonly #gl: WebGL2RenderingContext;
  readonly #program: WebGLProgram;
  readonly #shape: WebGLVertexArrayObject;
  readonly #count: number;
  readonly #places = new Map<string, WebGLUniformLocation | null>();

  constructor(gl: WebGL2RenderingContext, source: { vertex: string; fragment: string }, corners: number[]) {
    this.#gl = gl;
    this.#program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, source.vertex], [gl.FRAGMENT_SHADER, source.fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("The graphics were lost.");
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "A shader failed.");
      gl.attachShader(this.#program, shader);
    }
    gl.bindAttribLocation(this.#program, 0, "corner");
    gl.linkProgram(this.#program);
    if (!gl.getProgramParameter(this.#program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.#program) ?? "A program failed.");
    gl.useProgram(this.#program);
    gl.uniform1i(gl.getUniformLocation(this.#program, "art"), 1);
    this.#shape = gl.createVertexArray();
    this.#count = corners.length / 2;
    gl.bindVertexArray(this.#shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  draw(view: Float32Array | undefined, values: Record<string, number | readonly number[] | Point>): void {
    const gl = this.#gl;
    gl.useProgram(this.#program);
    gl.bindVertexArray(this.#shape);
    if (view) gl.uniformMatrix4fv(this.#place("view"), false, view);
    for (const [name, value] of Object.entries(values)) {
      const place = this.#place(name);
      if (typeof value === "number") gl.uniform1f(place, value);
      else if ("x" in value) gl.uniform3f(place, value.x, value.y, value.z);
      else if (value.length === 2) gl.uniform2fv(place, value);
      else if (value.length === 4) gl.uniform4fv(place, value);
      else gl.uniform3fv(place, value);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.#count);
  }

  #place(name: string): WebGLUniformLocation | null {
    let place = this.#places.get(name);
    if (place === undefined) {
      place = this.#gl.getUniformLocation(this.#program, name);
      this.#places.set(name, place);
    }
    return place;
  }
}

const SQUARE = [-1, -1, 1, -1, -1, 1, 1, 1];
const RIBBON = Array.from({ length: PIECES + 1 }, (_, piece) => [piece / PIECES, -1, piece / PIECES, 1]).flat();

const less = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y + a.z * b.z;

export class Picture {
  readonly #gl: WebGL2RenderingContext;
  readonly #faces: Faces;
  readonly #room: Program;
  readonly #glass: Program;
  readonly #thread: Program;
  readonly #agent: Program;

  constructor(gl: WebGL2RenderingContext, faces: Faces) {
    this.#gl = gl;
    this.#faces = faces;
    this.#room = new Program(gl, ROOM, SQUARE);
    this.#glass = new Program(gl, GLASS, SQUARE);
    this.#thread = new Program(gl, THREAD, RIBBON);
    this.#agent = new Program(gl, AGENT, SQUARE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  draw(view: Eye, room: Room): void {
    const gl = this.#gl;
    const { look, ground } = room;
    const window = [gl.drawingBufferWidth, gl.drawingBufferHeight] as const;
    gl.viewport(0, 0, ...window);
    const spread = Math.tan(view.fov / 2);
    this.#room.draw(undefined, {
      eye: view.eye, forward: view.forward, right: view.right, up: view.up, spread: [spread * window[0] / window[1], spread],
      above: look.above, horizon: look.horizon, below: look.below, grid: look.grid, ground,
    });

    const depth = (point: Point): number => dot(less(point, view.eye), view.forward);
    const things: { depth: number; draw: (mirror: number) => void }[] = [];
    for (const sheet of room.sheets) {
      const face = this.#faces.of(sheet.project, sheet.about);
      things.push({ depth: depth(sheet.centre), draw: (mirror) => this.#sheet(view, room, sheet, face, mirror) });
    }
    for (const thread of room.threads) {
      const ends = Math.max(depth(thread.from), depth(thread.to));
      things.push({ depth: ends + 0.01, draw: (mirror) => { if (mirror === 0) this.#line(view, room, thread, window); } });
    }
    things.sort((one, other) => other.depth - one.depth);
    if (room.reflection > 0) for (const thing of things) thing.draw(1);
    for (const thing of things) thing.draw(0);
    for (const agent of room.agents) this.#errand(view, look, agent, window);
  }

  #fade(view: Eye, spread: number, point: Point): number {
    const away = dot(less(point, view.eye), view.forward);
    const far = Math.exp(-Math.max(0, away - view.distance * 1.1) / (26 * Math.max(1, spread)));
    return far * Math.min(1, Math.max(0, (away - 1.2) / Math.max(1.5, view.distance * 0.35)));
  }

  #sheet(view: Eye, { look, ground, spread, reflection }: Room, sheet: Sheet, face: Face, mirror: number): void {
    const gl = this.#gl;
    const from = less(view.eye, sheet.centre);
    const away = Math.hypot(from.x, from.y, from.z);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, face.art ?? face.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, face.texture);
    const { centre, across, up, shown, clear, focus, near, flash } = sheet;
    this.#glass.draw(view.matrix, {
      centre, across, up, size: [sheet.halfWidth, sheet.halfHeight], ground, mirror, reflection,
      lean: [dot(from, across) / away * 0.14 + 0.02, dot(from, up) / away * 0.14 - 0.02],
      shown, clear, focus, near, flash, fade: this.#fade(view, spread, centre), shine: look.shine,
      ...tint(look.panel, look.bare, sheet.bare), alarm: look.alarm, frame: FRAME, pictured: face.art ? 1 : 0,
    });
  }

  #line(view: Eye, { look, spread, flow }: Room, thread: Thread, window: readonly [number, number]): void {
    const { from, middle, to, shown, near, stack } = thread;
    const strength = (stack ? 0.85 : 0.5) * (0.3 + 0.7 * near) * this.#fade(view, spread, middle);
    this.#ribbon(view, look, { from, middle, to }, [0, shown], look.thread, strength, stack ? 0.05 : 0.03, 0, window, flow);
  }

  #errand(view: Eye, look: Look, agent: Agent, window: readonly [number, number]): void {
    const { from, middle, to, at, way } = agent;
    const strength = agent.shown * Math.min(1, Math.max(0, (1.0 - way) / 0.06));
    this.#ribbon(view, look, { from, middle, to }, [Math.max(0, way - 0.34), way], look.agent, strength, 0.09, 1, window);
    this.#agent.draw(view.matrix, {
      centre: at, right: view.right, up: view.up, size: 0.62, tint: look.agent, strength, shine: look.shine, turn: way * 7,
    });
  }

  #ribbon(view: Eye, look: Look, line: { from: Point; middle: Point; to: Point }, span: readonly number[], tint: Colour,
    strength: number, wide: number, tail: number, window: readonly [number, number], flow = 0): void {
    const thin = 5 * Math.max(1, window[1] / 1100);
    this.#thread.draw(view.matrix, { ...line, span, window, tint, strength, wide, thin, tail, flow, shine: look.shine });
  }
}
