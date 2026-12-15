/** 2D affine matrices in SVG order [a b c d e f]: x' = a x + c y + e, y' = b x + d y + f. */
import type { Vec } from "./motion";

export type Mat = [number, number, number, number, number, number];

export const I: Mat = [1, 0, 0, 1, 0, 0];

/** m · n: apply n first, then m. */
export function mul(m: Mat, n: Mat): Mat {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

/** chain(A, B, C) = A·B·C (C is applied first). */
export const chain = (...ms: Mat[]): Mat => ms.reduce((a, b) => mul(a, b), I);

export const T = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];

export function R(deg: number, cx = 0, cy = 0): Mat {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return chain(T(cx, cy), [c, s, -s, c, 0, 0], T(-cx, -cy));
}

export function S(sx: number, sy: number, cx = 0, cy = 0): Mat {
  return chain(T(cx, cy), [sx, 0, 0, sy, 0, 0], T(-cx, -cy));
}

export function apply(m: Mat, p: Vec): Vec {
  return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
}

export function inv(m: Mat): Mat {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

/** The rotation a matrix applies, in degrees. */
export const angleOf = (m: Mat) => (Math.atan2(m[1], m[0]) * 180) / Math.PI;

export const svg = (m: Mat) => `matrix(${m.map((v) => +v.toFixed(5)).join(" ")})`;
