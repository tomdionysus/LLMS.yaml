// Copyright (c) 2026 Tom Cully. MIT License; see LICENSE in the repository root.
// The shaders. All colours are premultiplied; `shine` takes the cover away, so that light adds up.

const HEAD = `#version 300 es
precision highp float;
`;

/** The room: light from above, a horizon with no walls, and a floor whose grid fades away. */
export const ROOM = {
  vertex: `${HEAD}
in vec2 corner; out vec2 at;
void main() { at = corner; gl_Position = vec4(corner, 1.0, 1.0); }`,
  fragment: `${HEAD}
uniform vec3 eye, forward, right, up, above, horizon, below, grid;
uniform vec2 spread; uniform float ground;
in vec2 at; out vec4 colour;
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 ray = normalize(forward + right * at.x * spread.x + up * at.y * spread.y);
  vec3 c = mix(horizon, ray.y > 0.0 ? above : below, smoothstep(0.0, 0.75, abs(ray.y)));
  float reach = (ground - eye.y) / ray.y;
  vec2 place = (eye + ray * max(reach, 0.0)).xz / 3.0;
  vec2 width = fwidth(place);
  vec2 off = abs(fract(place - 0.5) - 0.5);
  vec2 lines = 1.0 - smoothstep(vec2(0.0), width * 1.4, off);
  vec2 heavy = 1.0 - smoothstep(vec2(0.0), fwidth(place / 5.0) * 1.4, abs(fract(place / 5.0 - 0.5) - 0.5));
  float ink = max(max(lines.x, lines.y) * 0.35, max(heavy.x, heavy.y) * 0.6);
  if (reach > 0.0) c = mix(c, grid, ink * exp(-reach / 24.0) * 0.8 * (1.0 - smoothstep(0.1, 0.6, max(width.x, width.y))));
  colour = vec4(c + (noise(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
}`,
};

/** A sheet of glass with a project's face on it. `lean` is how the back edge is seen past the front one. */
export const GLASS = {
  vertex: `${HEAD}
uniform mat4 view; uniform vec3 centre, across, up; uniform vec2 size; uniform float ground, mirror;
in vec2 corner; out vec2 at; out float height;
const float MARGIN = 1.1;
void main() {
  at = corner * (size + MARGIN);
  vec3 place = centre + across * at.x + up * at.y;
  height = place.y - ground;
  if (mirror > 0.5) place.y = 2.0 * ground - place.y;
  gl_Position = view * vec4(place, 1.0);
}`,
  fragment: `${HEAD}
uniform vec2 size, lean; uniform float pictured, mirror, reflection, shown, clear, focus, near, flash, fade, shine;
uniform vec3 glass, edge, ink, accent, glow, alarm; uniform vec4 frame; uniform sampler2D face, art;
in vec2 at; in float height; out vec4 colour;
float box(vec2 p) { vec2 q = abs(p) - size + 0.09; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.09; }
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grain(i), grain(i + vec2(1.0, 0.0)), f.x), mix(grain(i + vec2(0.0, 1.0)), grain(i + 1.0), f.x), f.y);
}
void over(inout vec4 under, vec3 c, float cover, float light) {
  under = vec4(c * cover, cover * (1.0 - light)) + under * (1.0 - cover * (1.0 - light));
}
void main() {
  float d = box(at), px = fwidth(d);
  float inside = 1.0 - smoothstep(-px, px, d);
  float back = box(at + lean);
  vec2 uv = at / size * 0.5 + 0.5;
  vec4 c = vec4(0.0);

  float halo = exp(-max(d, 0.0) * mix(5.5, 3.2, focus)) * (1.0 - inside) * smoothstep(1.1, 0.5, d);
  over(c, glow, halo * (0.10 + 0.34 * focus + 0.6 * flash + 0.10 * shine), shine);

  float body = mix(0.42, 0.50, clear) + 0.30 * focus + 0.08 * uv.y;
  over(c, glass, body * inside, 0.0);
  float fine = clamp(0.03 / px, 0.0, 1.0);
  float frost = (0.25 + 0.5 * noise(at * 1.7 + size.x) + 0.25 * noise(at * 5.0) + 0.22 * fine * (noise(at * 34.0) - 0.5)) * (1.0 - clear);
  over(c, glow, inside * frost * mix(0.22, 0.16, shine), shine);

  float band = dot(at, vec2(0.80, 0.60)) + lean.x * 9.0 + lean.y * 5.0;
  float sheen = smoothstep(-0.9, 0.3, band) * (1.0 - smoothstep(0.3, 0.42, band)) + 0.6 * smoothstep(0.6, 0.66, band) * (1.0 - smoothstep(0.66, 1.1, band));
  over(c, mix(vec3(1.0), edge, shine), inside * sheen * mix(0.30, 0.055, shine), shine);

  float rear = (1.0 - smoothstep(0.0, max(px * 1.5, 0.010), abs(back))) * inside;
  over(c, edge, rear * 0.28, shine * 0.7);
  float rim = exp(-max(-d, 0.0) * 11.0) * inside;
  over(c, edge, rim * (0.10 + 0.16 * focus + 0.1 * shine), shine);

  vec3 marks = texture(face, vec2(uv.x, 1.0 - uv.y)).rgb * inside;
  float stroke = mix(0.75, 1.0, clear);
  over(c, ink, marks.r * stroke, shine * 0.5);
  over(c, accent, marks.g * stroke, shine * 0.5);
  vec2 spot = (vec2(uv.x, 1.0 - uv.y) - frame.xy) / frame.zw;
  vec4 paint = texture(art, spot) * pictured * step(0.0, min(min(spot.x, spot.y), min(1.0 - spot.x, 1.0 - spot.y)));
  c = paint + c * (1.0 - paint.a);

  float line = 1.0 - smoothstep(0.0, max(px * 1.6, 0.013), abs(d + px * 0.5));
  over(c, edge, line * mix(0.45, 0.85, clear) * (0.75 + 0.25 * focus), shine * 0.5);

  float sweep = uv.y - (flash * 1.4 - 0.2);
  over(c, mix(accent, vec3(1.0), shine * 0.4), inside * flash * (exp(-abs(sweep) * 34.0) * 0.9 + exp(-max(sweep, 0.0) * 5.0) * step(0.0, sweep) * 0.22), shine);

  float seen = shown * fade * mix(0.34, 1.0, near);
  if (mirror > 0.5) seen *= reflection * mix(0.225, 0.275, shine) * exp(-max(height, 0.0) * 0.20) * step(0.0, height);
  colour = c * seen;
  if (mirror < 0.5) over(colour, alarm, marks.b * shown * fade * mix(0.85, 1.0, near), 0.0);
}`,
};

/**
 * A line, or with `tail` the light that an agent leaves on it, as a ribbon that always faces the viewer.
 * Faint lights run along a line to show which way it goes. `flow` is how far they are to the next one's place.
 */
export const THREAD = {
  vertex: `${HEAD}
uniform mat4 view; uniform vec3 from, middle, to; uniform vec2 window, span; uniform float wide, thin;
in vec2 corner; out vec2 at; out float start, end;
vec3 along(float t) { return mix(mix(from, middle, t), mix(middle, to, t), t); }
void main() {
  float t = mix(span.x, span.y, corner.x);
  vec3 place = along(t);
  vec4 here = view * vec4(place, 1.0), next = view * vec4(along(t + 0.01), 1.0);
  vec2 way = (next.xy / next.w - here.xy / here.w) * window;
  vec2 side = normalize(vec2(-way.y, way.x) + vec2(1e-6, 0.0));
  float pixels = max(wide * window.y * 1.2 / max(here.w, 0.1), thin);
  at = vec2(corner.x, corner.y);
  start = distance(place, from); end = distance(place, to);
  gl_Position = here + vec4(side * corner.y * pixels / window * here.w, 0.0, 0.0);
}`,
  fragment: `${HEAD}
uniform vec3 tint; uniform float strength, tail, shine, flow;
in vec2 at; in float start, end; out vec4 colour;
const float APART = 5.0;
void main() {
  float off = abs(at.y);
  float light = exp(-off * off * 40.0) + exp(-off * off * 5.0) * mix(0.16, 0.30, shine);
  light *= 1.0 - smoothstep(0.8, 1.0, off);
  float run = 0.0;
  if (tail > 0.5) light *= at.x * at.x * at.x * smoothstep(0.5, 1.4, start);
  else {
    float place = fract(start / APART - flow);
    run = pow(place, 6.0) * (1.0 - smoothstep(0.94, 1.0, place));
    light += exp(-off * off * 12.0) * run * 0.8;
    light *= smoothstep(0.7, 2.1, start) * smoothstep(0.7, 2.1, end) * (0.5 + 1.6 * run);
  }
  float cover = min(light * strength, 1.0);
  colour = vec4(mix(tint, vec3(1.0), run * 0.55 * shine) * cover, cover * (1.0 - shine));
}`,
};

/** An agent: a small bright stone in a ring, in a light of its own. */
export const AGENT = {
  vertex: `${HEAD}
uniform mat4 view; uniform vec3 centre, right, up; uniform float size;
in vec2 corner; out vec2 at;
void main() { at = corner; gl_Position = view * vec4(centre + (right * corner.x + up * corner.y) * size, 1.0); }`,
  fragment: `${HEAD}
uniform vec3 tint; uniform float strength, shine, turn;
in vec2 at; out vec4 colour;
void main() {
  float r = length(at), px = fwidth(r);
  vec2 p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * at;
  float stone = 1.0 - smoothstep(0.15 - px, 0.15 + px, abs(p.x) + abs(p.y));
  float ring = (1.0 - smoothstep(0.0, max(px * 1.4, 0.012), abs(r - 0.30))) * smoothstep(-0.2, 0.5, sin(atan(p.y, p.x) * 2.0));
  float halo = exp(-r * r * 9.0) * 0.5 * (1.0 - smoothstep(0.7, 1.0, r));
  float cover = min(1.0, halo + ring * 0.9) * strength;
  vec3 c = tint * cover;
  colour = vec4(c, cover * (1.0 - shine));
  vec3 heart = mix(tint, vec3(1.0), 0.55 * shine);
  colour = vec4(heart, 1.0) * stone * strength + colour * (1.0 - stone * strength);
}`,
};
