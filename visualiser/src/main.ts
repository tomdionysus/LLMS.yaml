// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The composition root: it builds every part, joins them, and runs the page.

import { OrbitCamera, Pointer } from "tenkai";
import { Faces } from "./adapters/faces.ts";
import { Page } from "./adapters/page.ts";
import { Picture } from "./adapters/picture.ts";
import { BrowserStore } from "./adapters/store.ts";
import { WebFetcher } from "./adapters/web.ts";
import { Crawler } from "./crawl.ts";
import { frame } from "./frame.ts";
import { Graph } from "./graph.ts";
import { Layout, type Point } from "./layout.ts";
import { between } from "./look.ts";
import { Stage } from "./stage.ts";
import { Visit } from "./visit.ts";

const FOV = Math.PI / 4;
const FARTHEST = 21;
const FARTHEST_OF_ALL = 70;
const GLIDE = 1.6;
/** Seconds for a light on a line to reach the place of the next. */
const FLOW = 3.6;
/** Milliseconds between pictures when only those lights move, which is slow enough to spare the battery. */
const SPARE = 30;

const canvas = document.querySelector("canvas")!;
const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
if (!gl) throw new Error("This page needs WebGL 2.");

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const graph = new Graph();
const layout = new Layout();
const stage = new Stage(graph, layout);
const crawler = new Crawler(new WebFetcher(20_000), graph, stage, { parallel: 4, reach: 3 });
const visit = new Visit(graph, crawler, stage, { push: (hash) => history.pushState(null, "", hash) },
  new BrowserStore(() => localStorage, "llms-yaml-visualiser."));
const picture = new Picture(gl, new Faces(gl, document.createElement("canvas"), document.createElement("canvas"), () => { dirty = true; }));
const camera = new OrbitCamera({ distance: 26, yaw: 0.35, pitch: 0.3, fov: FOV, nearest: 3, farthest: FARTHEST_OF_ALL, lowest: -0.25, highest: 1.3, far: 1000 });

/** How many times as far apart as they settle the panels are to hang. */
let spread = 1;
/** 1 with the light off, which is how the page begins, and 0 with it on. */
let wanted = 1;
let night = wanted;
let ground = -6;
let reflecting = 1;
let reflection = 1;
let flow = 0;
let dirty = true;
let last = 0;
let drawn = 0;
/** All the projects are shown, and not the focus. */
let whole = false;
/** The person has moved the view themselves, so that it is theirs to place. */
let touched = false;
let settled = true;
let clicked: string | undefined;

const glideTime = (): number => (calm.matches ? 0 : GLIDE);

/** How much of the view's width the detail covers, from 0 to 1. */
const covered = (): number =>
  page.detailed && canvas.clientWidth >= 900 ? (document.getElementById("detail")!.offsetWidth + 20) / canvas.clientWidth : 0;

const places = (ids: string[]): Point[] => ids.flatMap((id) => layout.heading(id) ?? []);

/** Goes to a target, with what is wanted in the part of the view that the detail leaves free. */
function go(target: Point, ids: string[], nearest: number, pitch: number, stay: boolean): void {
  const up = Math.tan(FOV / 2);
  const across = up * canvas.clientWidth / canvas.clientHeight;
  const free = 1 - covered();
  const wide = Math.max(1, spread);
  const panels = places(ids);
  const bystanders = places(graph.projects().map((one) => one.id).filter((id) => !ids.includes(id)));
  const place = frame(target, panels, { yaw: camera.yaw, distance: camera.distance }, pitch, { across: across * free, up: up * 0.86 }, nearest, bystanders);
  const yaw = stay ? camera.yaw : place.yaw;
  const distance = Math.min(place.distance, whole ? 68 * wide : FARTHEST * Math.sqrt(wide));
  const aside = across * (1 - free) * distance;
  camera.glide({ target: { x: target.x + Math.cos(yaw) * aside, y: target.y, z: target.z - Math.sin(yaw) * aside }, distance, yaw, pitch }, glideTime());
  dirty = true;
}

/** Turns the view to the focus with what is beside it, or with the detail open to the focus alone. */
function aim(stay: boolean): void {
  if (whole) {
    const ids = graph.projects().map((one) => one.id);
    const all = places(ids);
    const middle = (axis: keyof Point): number =>
      (Math.min(...all.map((one) => one[axis])) + Math.max(...all.map((one) => one[axis]))) / 2;
    if (all.length > 0) go({ x: middle("x"), y: middle("y"), z: middle("z") }, ids, 10, 0.2, stay);
    return;
  }
  const project = visit.focus;
  const centre = project && layout.heading(project.id);
  if (!project || !centre) return;
  go(centre, page.detailed ? [project.id] : [...graph.distances(project.id, 1).keys()], page.detailed ? 8 : 10, 0.1, stay);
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
  layout.spreadTo(amount, calm.matches);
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
    dirty = true;
  },
  remove: (id) => leave(() => visit.remove(id)),
  clear: () => leave(() => visit.clear()),
  overview: () => {
    whole = true;
    page.close();
    show();
  },
  spread: apart,
  reflect: (on) => {
    reflecting = on ? 1 : 0;
    dirty = true;
  },
  closed: () => show(true),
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
addEventListener("popstate", () => {
  visit.arrive(location.hash);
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

function settle(): void {
  if (calm.matches) [camera.ease, camera.coast] = [0, 0];
  else [camera.ease, camera.coast] = [0.1, 0.25];
}
calm.addEventListener("change", settle);

const matrix = new Float32Array(16);
let told = "";
function draw(now: number): void {
  requestAnimationFrame(draw);
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const flowing = !calm.matches && graph.projects().length > 1 && now - drawn >= SPARE;
  if (!dirty && !stage.moving && !camera.moving && !flowing) return;
  if (!calm.matches) flow = (flow + Math.min(100, now - drawn) / 1000 / FLOW) % 1;
  drawn = now;
  dirty = false;
  stage.step(seconds);
  // The panels have just come to rest: look again for the clearest place, unless the person chose one.
  const rest = stage.out === 0 && layout.calm;
  if (rest && !settled && !touched) show();
  settled = rest;
  camera.step(seconds);
  night = Math.abs(wanted - night) < 0.002 ? wanted : night + (wanted - night) * (1 - Math.exp(-seconds / 0.45));
  reflection = Math.abs(reflecting - reflection) < 0.002 ? reflecting : reflection + (reflecting - reflection) * (1 - Math.exp(-seconds / 0.3));
  const sheets = stage.sheets(camera.eye);
  const low = Math.min(-4, ...sheets.map((sheet) => sheet.centre.y - sheet.halfHeight)) - 1.6;
  ground += (low - ground) * (1 - Math.exp(-seconds / 0.8));
  if (night !== wanted || reflection !== reflecting || Math.abs(low - ground) > 0.002) dirty = true;

  const state = `${stage.out} ${graph.projects().map((project) => `${project.id} ${project.state}`).join()} ${visit.focus?.id} ${visit.focus?.name}`;
  if (state !== told) {
    told = state;
    visit.keep();
    page.tell(stage.out);
    page.trail(visit.trail, visit.focus);
    page.list(visit.loaded, visit.focus);
    if (page.detailed && visit.focus) page.detail(visit.focus);
  }
  picture.draw(
    { matrix: camera.matrix(matrix), eye: camera.eye, ...camera.axes, fov: FOV, distance: camera.distance },
    { sheets, threads: stage.threads(), agents: stage.agents(), look: between(night), ground, spread: layout.spread, reflection, flow },
  );
}

settle();
resize();
visit.start(location.hash);
page.tell(0);
if (innerWidth <= 620) document.querySelector("details")!.open = false;
show();
requestAnimationFrame(draw);
