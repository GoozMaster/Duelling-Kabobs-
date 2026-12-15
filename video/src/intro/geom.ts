import type { Vec } from "./motion";

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];
export const len = (a: Vec) => Math.hypot(a[0], a[1]);
export const norm = (a: Vec): Vec => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
export const perp = (a: Vec): Vec => [-a[1], a[0]];
export const ang = (a: Vec) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;
export const rot = (a: Vec, deg: number): Vec => {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
};
export const lerpV = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/**
 * Two-bone IK: the elbow for a shoulder S reaching for wrist target T with bone
 * lengths l1, l2. `bend` +1 / -1 picks which side the elbow goes. The target is
 * pulled in when it is out of reach, so the arm never snaps straight.
 */
export function ik(S: Vec, T: Vec, l1: number, l2: number, bend: number): { E: Vec; W: Vec } {
  let d = sub(T, S);
  let dist = len(d);
  const maxReach = (l1 + l2) * 0.995;
  const minReach = Math.abs(l1 - l2) + 1;
  if (dist > maxReach) {
    d = mul(norm(d), maxReach);
    dist = maxReach;
  }
  if (dist < minReach) {
    d = mul(norm(d), minReach);
    dist = minReach;
  }
  const W = add(S, d);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const dir = norm(d);
  const mid = add(S, mul(dir, a));
  const E = add(mid, mul(perp(dir), h * bend));
  return { E, W };
}

/**
 * Two-bone IK with a pole: the elbow bends towards the side of the shoulder→target
 * line that the pole point is on. Near that line the bend blends smoothly through
 * straight (the forearm pointing at the camera) instead of flipping.
 */
export function ikPole(S: Vec, T: Vec, l1: number, l2: number, pole: Vec, soft = 0.22): { E: Vec; W: Vec } {
  const d = sub(T, S);
  const p = sub(pole, S);
  const s = (d[0] * p[1] - d[1] * p[0]) / Math.max(1e-6, len(d) * len(p));
  const side = Math.max(-1, Math.min(1, s / soft));
  // the elbow lies on the pole side: with perp(dir) = (-dy, dx), cross > 0 means the pole is on the +perp side
  return ik(S, T, l1, l2, side);
}

/** Chaikin corner cutting: rounds the corners of a polyline, keeps the ends. */
export function chaikin(pts: Vec[], iterations = 3): Vec[] {
  let p = pts;
  for (let it = 0; it < iterations; it++) {
    const q: Vec[] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      q.push(lerpV(p[i], p[i + 1], 0.25), lerpV(p[i], p[i + 1], 0.75));
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

/** Resample a polyline to n points evenly spaced by arc length. */
export function resample(pts: Vec[], n: number): Vec[] {
  const seg: number[] = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + len(sub(pts[i], pts[i - 1])));
  const total = seg[seg.length - 1];
  const out: Vec[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const s = (total * k) / (n - 1);
    while (j < seg.length - 1 && seg[j] < s) j++;
    const s0 = seg[j - 1];
    const s1 = seg[j];
    const f = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
    out.push(lerpV(pts[j - 1], pts[j], f));
  }
  return out;
}

/** Offset a polyline by a width profile w(k) (k = 0..1 along it): left and right edges. */
export function ribbonEdges(pts: Vec[], width: (k: number) => number): { left: Vec[]; right: Vec[] } {
  const left: Vec[] = [];
  const right: Vec[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const nrm = perp(norm(sub(b, a)));
    const w = width(i / (n - 1)) / 2;
    left.push(add(pts[i], mul(nrm, w)));
    right.push(sub(pts[i], mul(nrm, w)));
  }
  return { left, right };
}

/** A closed filled ribbon (variable-width stroke) along a polyline, as an SVG path. */
export function ribbonPath(pts: Vec[], width: (k: number) => number) {
  const { left, right } = ribbonEdges(pts, width);
  return polyPath([...left, ...right.reverse()], true);
}

export function polyPath(pts: Vec[], close = false) {
  if (!pts.length) return "";
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) d += `L${pts[i][0].toFixed(2)},${pts[i][1].toFixed(2)}`;
  return close ? d + "Z" : d;
}

/** Smooth closed path through points (Catmull-Rom as cubic Béziers). */
export function smoothClosed(pts: Vec[], tension = 1) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: Vec = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Vec = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += `C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d + "Z";
}

/** Smooth open path through points. */
export function smoothOpen(pts: Vec[], tension = 1) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1: Vec = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Vec = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += `C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}
