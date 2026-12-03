// The track: a closed loop built from control points with a Catmull-Rom spline.
// The whole loop fits the 1280x720 view, so one screenshot shows the full track.
import { clamp } from './rng.js';

export const WORLD_W = 2400;
export const WORLD_H = 1400;
export const TRACK_HALF_WIDTH = 108;

// Control points of the loop, clockwise. The loop has a long back straight, a
// tight hairpin on the right, a fast kink on the left and a sweeping final turn.
const CONTROL = [
  { x: 420, y: 330 },
  { x: 1050, y: 250 },
  { x: 1750, y: 270 },
  { x: 2130, y: 430 },
  { x: 2050, y: 760 },
  { x: 2190, y: 1080 },
  { x: 1830, y: 1240 },
  { x: 1180, y: 1150 },
  { x: 900, y: 1290 },
  { x: 480, y: 1150 },
  { x: 270, y: 820 },
  { x: 300, y: 520 },
];

const SAMPLES = 720;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

// Sample the closed spline into evenly spaced points with a direction angle
// and a running distance along the loop.
export function buildTrack() {
  const raw = [];
  const n = CONTROL.length;
  const per = 48;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < per; s++) raw.push(catmullRom(p0, p1, p2, p3, s / per));
  }
  // Resample to even spacing so "distance along track" is honest.
  const pts = [];
  let total = 0;
  const segLen = [];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % raw.length];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    segLen.push(d);
    total += d;
  }
  const step = total / SAMPLES;
  let acc = 0;
  let seg = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const target = i * step;
    while (acc + segLen[seg] < target) {
      acc += segLen[seg];
      seg = (seg + 1) % raw.length;
    }
    const f = (target - acc) / segLen[seg];
    const a = raw[seg];
    const b = raw[(seg + 1) % raw.length];
    pts.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dist: target });
  }
  for (let i = 0; i < SAMPLES; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % SAMPLES];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return { points: pts, length: total, count: SAMPLES };
}

// Find the sample nearest to (x, y). Brute force over 720 points is cheap.
export function nearestSample(track, x, y) {
  let best = 0;
  let bestD = Infinity;
  const pts = track.points;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// A point on the loop at sample `index`, shifted sideways by `lateral` pixels
// (positive = left of the driving direction).
export function pointAt(track, index, lateral) {
  const p = track.points[((index % track.count) + track.count) % track.count];
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  return { x: p.x + nx * lateral, y: p.y + ny * lateral, angle: p.angle };
}

// How far around the loop a sample index is, as a fraction 0..1.
export function progressOf(track, index) {
  return index / track.count;
}

export function clampLateral(v) {
  return clamp(v, -TRACK_HALF_WIDTH + 30, TRACK_HALF_WIDTH - 30);
}
