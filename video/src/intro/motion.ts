/**
 * Keyframe tracks for the intro's character animation.
 *
 * A track is a list of keys; each key says what value is reached at time t and
 * how the motion INTO that key is eased. Everything is a pure function of time,
 * so every frame renders the same way on every run.
 */

export type Ease = (x: number) => number;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export const ease = {
  linear: (x: number) => x,
  in: (x: number) => x * x * x,
  out: (x: number) => 1 - (1 - x) ** 3,
  inOut: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
  /** soft both ends, for settles and holds */
  sine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
  /** overshoots by ~10% and settles: arrivals with weight */
  back: (x: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
  },
  /** a smaller overshoot */
  backSoft: (x: number) => {
    const c1 = 0.9;
    const c3 = c1 + 1;
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
  },
  /** fast start, long slow settle: snaps and hits */
  snap: (x: number) => 1 - (1 - x) ** 5,
  /** hold the previous value until the key, then jump (for swaps) */
  step: (x: number) => (x >= 1 ? 1 : 0),
};

export type Key<T> = { t: number; v: T; e?: Ease };

export function lerp(a: number, b: number, k: number) {
  return a + (b - a) * k;
}

/** The value of a numeric track at time t. */
export function track(keys: Key<number>[], t: number): number {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t <= k.t) {
      const a = keys[i - 1];
      const span = k.t - a.t;
      const x = span <= 0 ? 1 : clamp01((t - a.t) / span);
      return lerp(a.v, k.v, (k.e ?? ease.inOut)(x));
    }
  }
  return keys[keys.length - 1].v;
}

export type Vec = [number, number];

/** A track of 2D points (same keys for x and y). */
export function track2(keys: Key<Vec>[], t: number): Vec {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t <= k.t) {
      const a = keys[i - 1];
      const span = k.t - a.t;
      const x = span <= 0 ? 1 : clamp01((t - a.t) / span);
      const e = (k.e ?? ease.inOut)(x);
      return [lerp(a.v[0], k.v[0], e), lerp(a.v[1], k.v[1], e)];
    }
  }
  return keys[keys.length - 1].v;
}

/** The key in force at time t, for discrete states (hand shapes, layer order). */
export function stateAt<T>(keys: { t: number; v: T }[], t: number): T {
  let v = keys[0].v;
  for (const k of keys) if (t >= k.t) v = k.v;
  return v;
}

/** A damped spring's response to a step at `at`: 0 before, rings out to 0 after. */
export function ring(t: number, at: number, amount: number, freq = 9, decay = 6) {
  if (t < at) return 0;
  const d = t - at;
  return amount * Math.exp(-d * decay) * Math.sin(d * freq * Math.PI * 2);
}

/** Smooth 0→1 window with soft edges between a and b (fade width f). */
export function window01(t: number, a: number, b: number, f = 0.15) {
  const up = clamp01((t - a) / f);
  const down = clamp01((b - t) / f);
  return ease.sine(Math.min(up, down));
}

/** Deterministic value noise in [-1, 1], smooth in t. */
export function noise1(t: number, seed = 0) {
  const h = (n: number) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u);
}
