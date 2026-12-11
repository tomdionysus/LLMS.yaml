// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// Where each project hangs in space. Linked projects draw together and the rest keep apart.
// A project keeps the place it was given, so that nothing moves when another is found.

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
/** The forces on a new project hold for LIVELY seconds and then fade, and LONGEST is the most it is given. */
const LIVELY = 4;
const FADE = 2.5;
const LONGEST = 25;
/** No project hangs higher than this, or lower, so that the floor can stay where it is. */
const HIGHEST = 5;
/** A new project hangs at least this far behind the one looked at, and is drawn farther back than that. */
const BEHIND = 1.5;
const BACK = 5;
const BACKWARDS = 3;
/** How long a new spread takes to go most of its way. */
const SPREADING = 0.35;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** The project looked at, and the way from it to the viewer, as a yaw. */
export interface Sight {
  id: string;
  yaw: number;
}

/** How far a place is in front of the project looked at, with the way that counts as in front. */
interface Front {
  x: number;
  z: number;
  of(point: Point): number;
}

export class Layout {
  readonly #bodies = new Map<string, Body>();
  #links: { from: string; to: string }[] = [];
  #placed = 0;
  /** What every place is multiplied by, and what that is on its way to. */
  #spread = 1;
  #wanted = 1;

  get still(): boolean {
    return this.#spread === this.#wanted;
  }

  get spread(): number {
    return this.#spread;
  }

  /** How far below the middle a project may hang. */
  get depth(): number {
    return HIGHEST * this.#spread;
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

  /**
   * Takes the graph as it is now. Each new project is given a place among those that hang already, and
   * never in front of the one that is looked at.
   */
  arrange(ids: string[], links: { from: string; to: string }[], sight?: Sight): void {
    const wanted = new Set(ids);
    for (const id of this.#bodies.keys()) if (!wanted.has(id)) this.#bodies.delete(id);
    this.#links = links.filter((link) => wanted.has(link.from) && wanted.has(link.to));
    const fresh = new Set<Body>();
    for (const id of ids) {
      if (this.#bodies.has(id)) continue;
      const body = this.#start(id);
      this.#bodies.set(id, body);
      fresh.add(body);
    }
    if (fresh.size > 0) this.#settle(fresh, this.#front(sight));
  }

  /** Moves on by `seconds` towards the spread that was asked for. */
  step(seconds: number): void {
    const left = this.#wanted - this.#spread;
    this.#spread = Math.abs(left) < 0.0005 ? this.#wanted : this.#spread + left * (1 - Math.exp(-seconds / SPREADING));
  }

  #place(id: string, spread: number): Point | undefined {
    const body = this.#bodies.get(id);
    return body && { x: body.x * spread, y: body.y * spread, z: body.z * spread };
  }

  #front(sight: Sight | undefined): Front | undefined {
    const seen = sight && this.#bodies.get(sight.id);
    if (!seen) return undefined;
    const [x, z] = [Math.sin(sight.yaw), Math.cos(sight.yaw)];
    return { x, z, of: (point) => (point === seen ? -Infinity : (point.x - seen.x) * x + (point.z - seen.z) * z) };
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

  /** Lets the new ones find their places, in fixed steps, so that the same graph always settles in the same way. */
  #settle(fresh: Set<Body>, front: Front | undefined): void {
    const bodies = [...this.#bodies.values()];
    const links = this.#links.flatMap(({ from, to }) => {
      const [one, other] = [this.#bodies.get(from), this.#bodies.get(to)];
      return one && other && (fresh.has(one) || fresh.has(other)) ? [[one, other] as const] : [];
    });
    for (let age = 0; age < LONGEST; age += STEP) {
      const strength = STEP * Math.min(1, Math.exp((LIVELY - age) / FADE));
      const push = (body: Body, dx: number, dy: number, dz: number, amount: number): void => {
        body.speed.x += dx * amount * strength;
        body.speed.y += dy * amount * strength;
        body.speed.z += dz * amount * strength;
      };
      for (const one of fresh) {
        push(one, -one.x * CENTRE, -one.y * LEVEL, -one.z * CENTRE, 1);
        const near = front ? front.of(one) + BACK : 0;
        if (front && near > 0) push(one, -front.x, 0, -front.z, near * BACKWARDS);
        for (const other of bodies) {
          if (other === one) continue;
          const [dx, dy, dz] = [one.x - other.x, one.y - other.y, one.z - other.z];
          const square = Math.max(dx * dx + dy * dy + dz * dz, 0.25);
          push(one, dx, dy, dz, APART / (square * Math.sqrt(square)));
        }
      }
      for (const [from, to] of links) {
        const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
        const length = Math.max(Math.hypot(dx, dy, dz), 0.001);
        const amount = (PULL * (length - LENGTH)) / length;
        push(from, dx, dy, dz, amount);
        push(to, -dx, -dy, -dz, amount);
      }
      if (this.#advance(fresh, front) < STILL && age > LIVELY) break;
    }
    for (const body of bodies) body.speed = { x: 0, y: 0, z: 0 };
  }

  /** Moves the new ones by one step, and gives the speed of the fastest. */
  #advance(fresh: Set<Body>, front: Front | undefined): number {
    let fastest = 0;
    const slowing = Math.exp(-DRAG * STEP);
    for (const body of fresh) {
      const speed = Math.hypot(body.speed.x, body.speed.y, body.speed.z) * slowing;
      const kept = slowing * (speed > FASTEST ? FASTEST / speed : 1);
      for (const axis of ["x", "y", "z"] as const) {
        body.speed[axis] *= kept;
        body[axis] += body.speed[axis] * STEP;
      }
      body.y = Math.max(-HIGHEST, Math.min(HIGHEST, body.y));
      const near = front ? front.of(body) + BEHIND : 0;
      if (front && near > 0) [body.x, body.z] = [body.x - front.x * near, body.z - front.z * near];
      fastest = Math.max(fastest, Math.min(speed, FASTEST));
    }
    return fastest;
  }
}
