// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The composition root: it builds every part, joins them, and runs the page.

import { OrbitCamera, Pointer } from "tenkai";
import { linkTo } from "./address.ts";
import { Faces } from "./adapters/faces.ts";
import { Page } from "./adapters/page.ts";
import { Picture } from "./adapters/picture.ts";
import { BrowserStore } from "./adapters/store.ts";
import { WebFetcher } from "./adapters/web.ts";
import { Crawler } from "./crawl.ts";
import { face, frame, type Lens, type Place } from "./frame.ts";
import { Graph } from "./graph.ts";
import { Layout, type Point } from "./layout.ts";
import { between } from "./look.ts";
import { Settings } from "./settings.ts";
import { Stage } from "./stage.ts";
import { Visit } from "./visit.ts";

const FOV = Math.PI / 4;
const FARTHEST_OF_ALL = 70;
/** The panels hang this many times as far apart as they settle, and the slider goes from a fifth of it to five times it. */
const USUAL = 3;
const RANGE = 5;
const GLIDE = 1.6;
/** How far the floor is under the middle of the lowest panel there may be. */
const BELOW = 2.8;
/** Seconds for a light on a line to reach the place of the next. */
const FLOW = 3.6;
/** A step of so many seconds ends every change. */
const AT_ONCE = 60;
/** Milliseconds between pictures when only those lights move, which is slow enough to spare the battery. */
const SPARE = 30;

const canvas = document.querySelector("canvas")!;
const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
if (!gl) throw new Error("This page needs WebGL 2.");

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const store = new BrowserStore(() => localStorage, "llms-yaml-visualiser.");
const settings = new Settings(store);
const chosen = settings.chosen;
const graph = new Graph();
const layout = new Layout();
const stage = new Stage(graph, layout);
const crawler = new Crawler(new WebFetcher(20_000), graph, stage, { parallel: 4, reach: 3 });
const visit = new Visit(graph, crawler, stage, {
    push: (hash, step) => history.pushState(step, "", hash),
    replace: (hash, step) => history.replaceState(step, "", location.pathname + hash),
  },
  store);
const picture = new Picture(gl, new Faces(gl, document.createElement("canvas"), document.createElement("canvas"), () => { dirty = true; }));
const camera = new OrbitCamera({ distance: 26, yaw: 0.35, pitch: 0.3, fov: FOV, nearest: 3, farthest: FARTHEST_OF_ALL, lowest: -0.25, highest: 1.3, far: 5000 });

/** How many times as far apart as they settle the panels are to hang. */
let spread = spreadAt(chosen.distance ?? 0);
/** 1 with the light off, which is how a first visit begins, and 0 with it on. */
let wanted = chosen.night === false ? 0 : 1;
let night = wanted;
let reflecting = chosen.reflections === false ? 0 : 1;
let reflection = reflecting;
let flow = 0;
/** Things move smoothly. Otherwise each is at once where it goes. */
let animated = chosen.animations ?? !calm.matches;
let dirty = true;
let last = 0;
let drawn = 0;
/** All the projects are shown, and not the focus. */
let whole = false;
/** The person has moved the view themselves, so that it is theirs to place. */
let touched = false;
/** What was known of the focus when the view last turned to it. */
let framed = "";
let home = true;
let clicked: string | undefined;

/** What a place on the slider, from -1 to 1, stands for. */
function spreadAt(slide: number): number {
  return USUAL * RANGE ** slide;
}

/** The number of a step, as the browser kept it. */
const stepOf = (state: unknown): number | undefined => (typeof state === "number" ? state : undefined);

const glideTime = (): number => (animated ? GLIDE : 0);

/** How much of the view's width the detail covers, from 0 to 1. */
const covered = (): number =>
  page.detailed && canvas.clientWidth >= 900 ? (document.getElementById("detail")!.offsetWidth + 20) / canvas.clientWidth : 0;

const places = (ids: string[]): Point[] => ids.flatMap((id) => layout.heading(id) ?? []);

/** Goes to a place, found by `choose`, with the target in the middle of what the detail leaves free. */
function go(target: Point, pitch: number, stay: boolean, choose: (lens: Lens) => Place): void {
  const up = Math.tan(FOV / 2);
  const across = up * canvas.clientWidth / canvas.clientHeight;
  const free = 1 - covered();
  const { yaw, distance } = choose({ across: across * free, up });
  const aside = across * (1 - free) * distance;
  camera.glide({ target: { x: target.x + Math.cos(yaw) * aside, y: target.y, z: target.z - Math.sin(yaw) * aside }, distance, yaw, pitch }, glideTime());
  dirty = true;
}

/** Turns the view to the focus, or to all there is. */
function aim(stay: boolean): void {
  if (whole) {
    const ids = graph.projects().map((one) => one.id);
    const all = places(ids);
    const middle = (axis: keyof Point): number =>
      (Math.min(...all.map((one) => one[axis])) + Math.max(...all.map((one) => one[axis]))) / 2;
    const centre = { x: middle("x"), y: middle("y"), z: middle("z") };
    if (all.length > 0) go(centre, 0.2, stay, ({ across, up }) => {
      const place = frame(centre, all, camera.destination.yaw, 0.2, { across, up: up * 0.86 }, 10);
      return { yaw: stay ? camera.destination.yaw : place.yaw, distance: Math.min(place.distance, camera.farthest) };
    });
    return;
  }
  const project = visit.focus;
  const centre = project && layout.heading(project.id);
  if (!project || !centre) return;
  const beside = [...graph.distances(project.id, 1).keys()].filter((id) => id !== project.id);
  const others = graph.projects().map((one) => one.id).filter((id) => id !== project.id && !beside.includes(id));
  go(centre, 0.1, stay, (lens) => face(centre, places(beside), places(others), camera.destination.yaw, 0.1, lens, stay));
}

/** Shows what is looked at now, and gives the view back to the page if the person had moved it. */
function show(stay = false): void {
  touched = false;
  stage.whole(whole);
  const project = visit.focus;
  if (!whole && project) {
    if (page.detailed) page.detail(project);
    page.trail(visit.trail, project);
  }
  aim(stay);
}

/** Hangs the panels closer or farther apart. A view that the person chose keeps what it shows. */
function apart(amount: number): void {
  const by = amount / spread;
  spread = amount;
  layout.spreadTo(amount, !animated);
  camera.farthest = FARTHEST_OF_ALL * Math.max(1, amount);
  dirty = true;
  if (!touched) return aim(true);
  const { target: { x, y, z }, distance } = camera.destination;
  camera.glide({ target: { x: x * by, y: y * by, z: z * by }, distance: distance * by }, glideTime());
}

const look = (id: string): void => {
  whole = false;
  visit.look(id);
  show();
};
const detail = (id: string): void => {
  whole = false;
  visit.look(id);
  if (visit.focus) page.detail(visit.focus);
  show();
};

/** Takes projects out. The view moves only if what it showed has gone, or if it showed everything. */
function leave(take: () => void): void {
  const focus = visit.focus;
  take();
  dirty = true;
  if (!visit.focus) whole = false;
  if (visit.focus !== focus) page.close();
  if (visit.focus !== focus || whole) show(whole);
  else if (page.detailed && visit.focus) page.detail(visit.focus);
}

const page = new Page(document, graph, {
  open: (typed) => {
    const opened = visit.open(typed);
    if (opened) whole = false;
    if (opened) show();
    return opened;
  },
  give: (text) => {
    const problem = visit.give(text);
    if (problem !== undefined) return problem;
    whole = false;
    show();
    return undefined;
  },
  look,
  detail,
  retry: (id) => {
    const project = graph.project(id);
    if (project) crawler.retry(project);
  },
  light: () => {
    wanted = 1 - wanted;
    page.night(wanted === 1);
    settings.choose({ night: wanted === 1 });
    dirty = true;
  },
  remove: (id) => leave(() => visit.remove(id)),
  clear: () => leave(() => visit.clear()),
  overview: () => {
    whole = true;
    page.close();
    show();
  },
  spread: (slide) => {
    apart(spreadAt(slide));
    settings.choose({ distance: slide });
  },
  animate: (on) => {
    animate(on);
    settings.choose({ animations: on });
  },
  reflect: (on) => {
    reflecting = on ? 1 : 0;
    settings.choose({ reflections: on });
    dirty = true;
  },
  closed: () => show(true),
  link: (manifest) => linkTo(location.origin + location.pathname, manifest),
  // A page that is not served securely has no clipboard.
  copy: async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  },
  back: () => history.back(),
  forward: () => history.forward(),
});

const under = (x: number, y: number) => {
  const ray = camera.ray(x, y);
  return stage.sheets(camera.eye).flatMap((sheet) => {
    const hit = graph.project(sheet.project.id) === sheet.project ? ray.panel(sheet) : null;
    return hit ? [{ sheet, hit }] : [];
  }).sort((one, other) => one.hit.distance - other.hit.distance)[0];
};

new Pointer({
  element: canvas,
  move: (event) => page.pointing(under(event.x, event.y) !== undefined),
  click: (event) => {
    clicked = under(event.x, event.y)?.sheet.project.id;
    if (clicked !== undefined) look(clicked);
  },
  // The first click has set the view moving, so this is about the panel that it chose.
  doubleClick: () => {
    if (clicked !== undefined) detail(clicked);
  },
  dragStart: (event) => { touched = true; if (event.button === 0) camera.grab(event.x, event.y, under(event.x, event.y)?.hit.point); },
  drag: (event) => { if (event.button === 0) camera.drag(event.x, event.y); else camera.turn(-event.dx * 0.005, event.dy * 0.005); },
  dragEnd: () => camera.drop(),
  zoom: (event) => {
    touched = true;
    camera.zoom(event.factor, event.x, event.y, under(event.x, event.y)?.hit.point);
  },
});

addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !page.detailed) return;
  page.close();
  show(true);
});
addEventListener("popstate", (event) => {
  visit.arrive(location.hash, stepOf(event.state));
  whole = false;
  if (!visit.focus) page.close();
  show();
  dirty = true;
});

function resize(): void {
  const dots = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * dots);
  canvas.height = Math.round(canvas.clientHeight * dots);
  camera.resize(canvas.clientWidth, canvas.clientHeight);
  dirty = true;
}
addEventListener("resize", () => {
  resize();
  if (!touched) show();
});

function animate(on: boolean): void {
  animated = on;
  [camera.ease, camera.coast] = on ? [0.1, 0.25] : [0, 0];
  if (!on) camera.snap(camera.destination);
  page.moving(on);
  dirty = true;
}
// What the person now asks of the whole system comes after what they chose here before.
calm.addEventListener("change", () => {
  animate(!calm.matches);
  settings.choose({ animations: undefined });
});

const matrix = new Float32Array(16);
let told = "";
function draw(now: number): void {
  requestAnimationFrame(draw);
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const flowing = animated && graph.projects().length > 1 && now - drawn >= SPARE;
  if (!dirty && !stage.moving && !camera.moving && !flowing) return;
  if (animated) flow = (flow + Math.min(100, now - drawn) / 1000 / FLOW) % 1;
  drawn = now;
  dirty = false;
  stage.facing(whole ? undefined : camera.destination.yaw);
  const pace = animated ? seconds : AT_ONCE;
  stage.step(pace);
  // What the focus names has just hung, or with all in view every agent has come home: look again for
  // the clearest place, unless the person chose one. Other discoveries do not move the view.
  const known = `${visit.focus?.id} ${visit.focus?.state === "read"}`;
  const back = stage.out === 0;
  if (!touched && (whole ? back && !home : known !== framed)) show();
  [framed, home] = [known, back];
  camera.step(seconds);
  night = Math.abs(wanted - night) < 0.002 ? wanted : night + (wanted - night) * (1 - Math.exp(-pace / 0.45));
  reflection = Math.abs(reflecting - reflection) < 0.002 ? reflecting : reflection + (reflecting - reflection) * (1 - Math.exp(-pace / 0.3));
  const sheets = stage.sheets(camera.eye);
  if (night !== wanted || reflection !== reflecting) dirty = true;

  const state = `${stage.out} ${graph.projects().map((project) => `${project.id} ${project.state}`).join()} ${visit.focus?.id} ${visit.focus?.name} ${visit.back} ${visit.forward}`;
  if (state !== told) {
    told = state;
    visit.keep();
    page.tell(stage.out);
    page.trail(visit.trail, visit.focus);
    page.list(visit.loaded, visit.focus);
    page.steps(visit.back, visit.forward);
    if (page.detailed && visit.focus) page.detail(visit.focus);
  }
  picture.draw(
    { matrix: camera.matrix(matrix), eye: camera.eye, ...camera.axes, fov: FOV, distance: camera.distance },
    { sheets, threads: stage.threads(), agents: stage.agents(), look: between(night), ground: -layout.depth - BELOW, spread: layout.spread, reflection, flow },
  );
}

page.night(wanted === 1);
page.apart(chosen.distance ?? 0);
page.reflecting(reflecting === 1);
animate(animated);
resize();
layout.spreadTo(spread, true);
camera.farthest = FARTHEST_OF_ALL * Math.max(1, spread);
stage.facing(camera.yaw);
const step = stepOf(history.state) ?? 0;
history.replaceState(step, "");
const understood = visit.start(location.hash, new URLSearchParams(location.search).getAll("repo"), step);
page.tell(0);
if (!understood) page.misread();
if (innerWidth <= 620) document.querySelector("details")!.open = false;
show();
requestAnimationFrame(draw);
