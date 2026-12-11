// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Where each project hangs in space. Linked projects draw together and the rest keep apart.

export interface Point {
  x: number;
  y: number;
  z: number;
}

interface Body extends Point {
  speed: Point;
}

const APART = 60;
const LENGTH = 6;
const PULL = 2.5;
const CENTRE = 0.12;
/** A screen is wider than it is high, and so is the graph. */
const LEVEL = 0.75;
const DRAG = 2.6;
const FASTEST = 9;
const STEP = 1 / 60;
const STILL = 0.004;
/** The forces hold for LIVELY seconds after a change and then fade, so that the graph comes to rest. */
const LIVELY = 4;
const FADE = 2.5;
/** How long a new spread takes to go most of its way. */
const SPREADING = 0.35;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export class Layout {
  readonly #bodies = new Map<string, Body>();
  #links: { from: string; to: string }[] = [];
  #placed = 0;
  #owed = 0;
  #age = 0;
  #still = true;
  #held: string | undefined;
  /** What every place is multiplied by, and what that is on its way to. */
  #spread = 1;
  #wanted = 1;

  get still(): boolean {
    return this.#still && this.#spread === this.#wanted;
  }

  get spread(): number {
    return this.#spread;
  }

  /** The panels are almost where they will rest. */
  get calm(): boolean {
    return this.#still || this.#age > LIVELY * 0.75;
  }

  at(id: string): Point | undefined {
    return this.#place(id, this.#spread);
  }

  /** Where it will be once the panels have spread as far as was asked. */
  heading(id: string): Point | undefined {
    return this.#place(id, this.#wanted);
  }

  /** Sets how far apart the panels hang: 1 is as they settle. The shape of the graph stays as it is. */
  spreadTo(amount: number, atOnce: boolean): void {
    this.#wanted = amount;
    if (atOnce) this.#spread = amount;
  }

  /** Takes the graph as it is now. A new project starts beside one that it is linked to. */
  arrange(ids: string[], links: { from: string; to: string }[]): void {
    const wanted = new Set(ids);
    for (const id of this.#bodies.keys()) if (!wanted.has(id)) this.#bodies.delete(id);
    this.#links = links.filter((link) => wanted.has(link.from) && wanted.has(link.to));
    for (const id of ids) if (!this.#bodies.has(id)) this.#bodies.set(id, this.#start(id));
    this.#age = 0;
    this.#still = false;
  }

  /** Keeps this project where it is, so that it does not drift while it is looked at. */
  hold(id: string | undefined): void {
    this.#held = id;
  }

  /** Moves on by `seconds`, in fixed steps, so that the same graph always settles in the same way. */
  step(seconds: number): void {
    const left = this.#wanted - this.#spread;
    this.#spread = Math.abs(left) < 0.0005 ? this.#wanted : this.#spread + left * (1 - Math.exp(-seconds / SPREADING));
    this.#owed = Math.min(this.#owed + seconds, 0.1);
    while (this.#owed >= STEP && !this.#still) {
      this.#owed -= STEP;
      this.#advance();
    }
  }

  #place(id: string, spread: number): Point | undefined {
    const body = this.#bodies.get(id);
    return body && { x: body.x * spread, y: body.y * spread, z: body.z * spread };
  }

  #start(id: string): Body {
    const link = this.#links.find((one) =>
      (one.to === id && this.#bodies.has(one.from)) || (one.from === id && this.#bodies.has(one.to)));
    const beside = link && this.#bodies.get(link.to === id ? link.from : link.to);
    const turn = this.#placed * GOLDEN_ANGLE;
    const height = ((this.#placed * 0.618) % 1) * 1.2 - 0.6;
    const out = this.#placed === 0 ? 0 : 2;
    this.#placed += 1;
    return {
      x: (beside?.x ?? 0) + Math.cos(turn) * out,
      y: (beside?.y ?? 0) + height * out,
      z: (beside?.z ?? 0) + Math.sin(turn) * out,
      speed: { x: 0, y: 0, z: 0 },
    };
  }

  #advance(): void {
    const bodies = [...this.#bodies.values()];
    this.#age += STEP;
    const strength = STEP * Math.min(1, Math.exp((LIVELY - this.#age) / FADE));
    const push = (body: Body, dx: number, dy: number, dz: number, amount: number): void => {
      body.speed.x += dx * amount * strength;
      body.speed.y += dy * amount * strength;
      body.speed.z += dz * amount * strength;
    };
    bodies.forEach((one, index) => {
      push(one, -one.x * CENTRE, -one.y * LEVEL, -one.z * CENTRE, 1);
      for (const other of bodies.slice(index + 1)) {
        const [dx, dy, dz] = [one.x - other.x, one.y - other.y, one.z - other.z];
        const square = Math.max(dx * dx + dy * dy + dz * dz, 0.25);
        const amount = APART / (square * Math.sqrt(square));
        push(one, dx, dy, dz, amount);
        push(other, -dx, -dy, -dz, amount);
      }
    });
    for (const link of this.#links) {
      const [from, to] = [this.#bodies.get(link.from), this.#bodies.get(link.to)];
      if (!from || !to) continue;
      const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
      const length = Math.max(Math.hypot(dx, dy, dz), 0.001);
      const amount = (PULL * (length - LENGTH)) / length;
      push(from, dx, dy, dz, amount);
      push(to, -dx, -dy, -dz, amount);
    }
    const held = this.#held === undefined ? undefined : this.#bodies.get(this.#held);
    if (held) held.speed = { x: 0, y: 0, z: 0 };
    let fastest = 0;
    const slowing = Math.exp(-DRAG * STEP);
    for (const body of bodies) {
      const speed = Math.hypot(body.speed.x, body.speed.y, body.speed.z) * slowing;
      const kept = slowing * (speed > FASTEST ? FASTEST / speed : 1);
      for (const axis of ["x", "y", "z"] as const) {
        body.speed[axis] *= kept;
        body[axis] += body.speed[axis] * STEP;
      }
      fastest = Math.max(fastest, Math.min(speed, FASTEST));
    }
    this.#still = this.#age > LIVELY && fastest < STILL;
  }
}
