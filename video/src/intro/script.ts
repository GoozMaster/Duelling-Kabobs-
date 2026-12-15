/**
 * The intro's acting, as pure functions of time. Every pose is keyed here;
 * Intro.tsx only draws what poseAt(t) returns.
 *
 * Spaces: "world" is the source picture's pixels (1122 x 1402) standing on the
 * ground; "body" is the same frame carried by the body's transform B (lean,
 * squash, bounce about the feet); "head" is body space carried by H (tilt and
 * bob about the neck). The camera maps world to the 1080 x 1080 screen.
 */
import { type ArmPose, handFrame, type HandShape, targetForGrip } from "./arm";
import cues from "./cues.json";
import nv from "./nv.json";
import { type BrowState, type EyeState, mixMouth, type MouthState, V } from "./face";
import { LINES, type LineId, lipAt } from "./lipsync";
import { type Ease, ease, lerp, noise1, ring, stateAt, track, track2, type Vec, window01 } from "./motion";
import { apply, chain, inv, type Mat, R, S, T } from "./xf";

export const FPS = cues.fps;
export const DURATION = cues.duration;
export const CUE = cues.lines as Record<LineId, number>;
/** the sigh (voice without words) */
export const NV = nv as { sigh: { at: number } };

/** the closing bob starts as the chant settles (the hero loop's rhythm) */
const T_BOB = 14.7;

export const S_R: Vec = [438, 440];
export const S_L: Vec = [765, 448];
const FEET: Vec = [600, 1380];
const NECK: Vec = [595, 425];

/* ── generic keyed interpolation ─────────────────────────────────────────── */

type K = { t: number; e?: Ease };

function seg<Q extends K>(keys: Q[], t: number): [Q, Q, number] {
  if (t <= keys[0].t) return [keys[0], keys[0], 0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1];
      const b = keys[i];
      const x = Math.min(1, Math.max(0, (t - a.t) / Math.max(1e-6, b.t - a.t)));
      return [a, b, (b.e ?? ease.inOut)(x)];
    }
  }
  const last = keys[keys.length - 1];
  return [last, last, 0];
}

const lv = (a: Vec, b: Vec, k: number): Vec => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const addV = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];

/* ── camera ─────────────────────────────────────────────────────────────── */

type CamK = K & { c: Vec; s: number };
const CAM: CamK[] = [
  { t: 0, c: [575, 548], s: 0.9 },
  { t: 7.12, c: [575, 538], s: 0.925, e: ease.linear },
  { t: 7.3, c: [578, 522], s: 0.97, e: ease.snap },
  { t: 10.25, c: [576, 518], s: 0.975, e: ease.linear },
  { t: 11.95, c: [570, 262], s: 1.15, e: ease.inOut },
  { t: 16.3, c: [570, 254], s: 1.185, e: ease.linear },
];

function camera(t: number): Mat {
  const [a, b, k] = seg(CAM, t);
  const c = lv(a.c, b.c, k);
  const s = lerp(a.s, b.s, k);
  // a short jolt when the fists slam down on "Damn"
  const jolt = ring(t, CUE.b + 0.12, 5, 7, 9);
  return chain(T(540, 540 + jolt), S(s, s), T(-c[0], -c[1]));
}

/* ── body ───────────────────────────────────────────────────────────────── */

/** sq > 0 squashes (shorter, wider); off moves the whole body; lean tilts about the feet. */
type BodyK = K & { off: Vec; lean: number; sq: number };
const b0 = { off: [0, 0] as Vec, lean: 0, sq: 0 };
/** The chant's two beats: "DOWN" at the line's start and "HUN-" at `hun` seconds in. Each beat is a
 *  quick rise over ~3 frames from a held pose, then a slower settle. */
const HUN = { f1: 0.46, f2: 0.41 };
const chantBody = (at: number, hun: number): BodyK[] => [
  { t: at - 0.08, off: [0, 0], lean: 0, sq: 0.004 },
  { t: at + 0.02, off: [0, -14], lean: 0.4, sq: -0.022, e: ease.out },
  { t: at + hun - 0.09, off: [0, 2], lean: 0, sq: 0.012 },
  { t: at + hun + 0.01, off: [0, -14], lean: 0.4, sq: -0.022, e: ease.out },
  { t: at + 0.85, off: [0, 0], lean: 0, sq: 0.006 },
];
const BODY: BodyK[] = [
  { t: 0, ...b0 },
  { t: 0.45, off: [0, 2], lean: 0, sq: 0.004 },
  { t: 1.05, off: [-4, -2], lean: -0.8, sq: -0.006, e: ease.backSoft },
  { t: 3.15, off: [-4, -2], lean: -0.8, sq: -0.004 },
  { t: 3.85, off: [0, -8], lean: 0, sq: -0.022 },
  { t: CUE.b + 0.12, off: [0, 6], lean: 0, sq: 0.03, e: ease.snap },
  { t: CUE.b + 0.42, off: [0, 0], lean: 0, sq: 0.004 },
  { t: 4.65, off: [0, -8], lean: 0.6, sq: -0.014, e: ease.backSoft },
  { t: 5.6, off: [0, -6], lean: 0.6, sq: -0.01 },
  { t: 6.35, off: [0, 10], lean: 0, sq: 0.024 },
  { t: 7.08, off: [0, 11], lean: 0, sq: 0.026 },
  { t: 7.2, off: [0, -9], lean: 0, sq: -0.03, e: ease.snap },
  { t: 7.6, off: [0, -3], lean: 0, sq: -0.008 },
  { t: 8.3, off: [0, -2], lean: 0, sq: -0.006 },
  { t: 8.46, off: [0, -12], lean: 0, sq: -0.03, e: ease.back },
  { t: 8.9, off: [0, -3], lean: 0, sq: -0.008 },
  { t: 10.05, off: [0, -2], lean: 0, sq: -0.006 },
  { t: 10.45, off: [-18, 4], lean: -3.0, sq: 0.006 },
  { t: 10.62, off: [-18, 8], lean: -3.2, sq: 0.03, e: ease.out },
  { t: 11.12, off: [0, -16], lean: 1.0, sq: -0.034, e: ease.out },
  { t: 11.5, off: [0, 0], lean: 0, sq: 0, e: ease.backSoft },
  ...chantBody(CUE.f1, HUN.f1),
  ...chantBody(CUE.f2, HUN.f2),
  { t: 14.75, ...b0 },
];

function body(t: number): { B: Mat; lean: number } {
  const [a, b, k] = seg(BODY, t);
  let off = lv(a.off, b.off, k);
  const lean = lerp(a.lean, b.lean, k);
  // breathing, and the easy bob of the closing hold (the hero loop's rhythm)
  let sq = lerp(a.sq, b.sq, k) + 0.004 * Math.sin((t / 3.1) * Math.PI * 2);
  const bob = window01(t, T_BOB, 99, 0.4);
  off = addV(off, [0, -6 * bob * (0.5 - 0.5 * Math.cos((t - T_BOB) * Math.PI * 2 * 1.05))]);
  sq += -0.008 * bob * (0.5 - 0.5 * Math.cos((t - T_BOB) * Math.PI * 2 * 1.05));
  const B = chain(T(FEET[0] + off[0], FEET[1] + off[1]), R(lean), S(1 + sq * 0.5, 1 - sq), T(-FEET[0], -FEET[1]));
  return { B, lean };
}

/* ── head ───────────────────────────────────────────────────────────────── */

type HeadK = K & { tilt: number; off: Vec };
const chantHead = (at: number, hun: number): HeadK[] => [
  { t: at - 0.05, tilt: 0, off: [0, 0] },
  { t: at + 0.05, tilt: -4, off: [0, -6], e: ease.out },
  { t: at + hun - 0.06, tilt: 1, off: [0, 2] },
  { t: at + hun + 0.04, tilt: -4, off: [0, -6], e: ease.out },
  { t: at + 0.88, tilt: 0, off: [0, 0] },
];
const HEAD: HeadK[] = [
  { t: 0, tilt: -2, off: [0, 0] },
  { t: 1.05, tilt: -6, off: [-2, 2] },
  { t: 2.2, tilt: -5, off: [-2, 1] },
  { t: 3.1, tilt: -5, off: [-2, 1] },
  { t: 3.85, tilt: 0, off: [0, -4] },
  { t: CUE.b + 0.14, tilt: 3, off: [0, 9], e: ease.snap },
  { t: CUE.b + 0.45, tilt: 0, off: [0, 0] },
  { t: 4.7, tilt: 7, off: [0, 7], e: ease.backSoft },
  { t: 5.6, tilt: 6, off: [0, 6] },
  { t: 6.4, tilt: -2, off: [0, 14] },
  { t: 7.08, tilt: -2, off: [0, 15] },
  { t: 7.2, tilt: -1, off: [0, -8], e: ease.snap },
  { t: 7.55, tilt: 0, off: [0, -3] },
  { t: 7.95, tilt: -4, off: [-4, 0] },
  { t: 8.3, tilt: -3, off: [-3, 0] },
  { t: 8.46, tilt: 3, off: [0, -10], e: ease.back },
  { t: 8.8, tilt: 2, off: [0, -3] },
  { t: 9.0, tilt: 5, off: [0, 5] },
  { t: 9.2, tilt: 1, off: [0, -2] },
  { t: 9.42, tilt: 5, off: [0, 5] },
  { t: 9.68, tilt: 1, off: [0, -2] },
  { t: 10.05, tilt: 0, off: [0, 0] },
  { t: 10.45, tilt: -5, off: [-2, 3] },
  { t: 11.15, tilt: -3, off: [0, -4], e: ease.out },
  { t: 11.6, tilt: -1, off: [0, 0] },
  ...chantHead(CUE.f1, HUN.f1),
  ...chantHead(CUE.f2, HUN.f2),
  { t: 14.8, tilt: -2, off: [0, 0] },
];

function head(t: number): Mat {
  const [a, b, k] = seg(HEAD, t);
  const tilt = lerp(a.tilt, b.tilt, k) + 0.7 * noise1(t * 0.6, 3);
  const off = lv(a.off, b.off, k);
  const bob = window01(t, T_BOB, 99, 0.4) * 3 * Math.sin((t - T_BOB) * Math.PI * 2 * 1.05 - 0.6);
  return chain(T(off[0], off[1] + bob), R(tilt, NECK[0], NECK[1]));
}

/* ── the sign ───────────────────────────────────────────────────────────── */

export const SIGN_SCALE = 1.05;
/** world px of stick under the board */
export const SIGN_BELOW = 647;
const SIGN_REST = { ground: [175, 1385] as Vec, th: 6 };
const T_GRAB = 10.45;
const up = (th: number): Vec => [Math.sin((th * Math.PI) / 180), -Math.cos((th * Math.PI) / 180)];

/** A sign pose: G the grip point, th the tilt (0 upright), g the grip's distance below the board. */
export type SignPose = { G: Vec; th: number; g: number };

function signRestWorld(g: number): SignPose {
  const u = up(SIGN_REST.th);
  const bottom: Vec = [SIGN_REST.ground[0] + u[0] * SIGN_BELOW, SIGN_REST.ground[1] + u[1] * SIGN_BELOW];
  return { G: [bottom[0] - u[0] * g, bottom[1] - u[1] * g], th: SIGN_REST.th, g };
}
const GRAB_G = 34;

type SignK = K & SignPose;
const signGrabBody = (() => {
  const { B, lean } = body(T_GRAB);
  const w = signRestWorld(GRAB_G);
  return { G: apply(inv(B), w.G), th: w.th - lean, g: GRAB_G };
})();
const chantSign = (at: number, hun: number): SignK[] => [
  { t: at - 0.08, G: [348, 440], th: -3, g: 270 },
  { t: at + 0.02, G: [346, 402], th: -5, g: 270, e: ease.out },
  { t: at + hun - 0.09, G: [348, 440], th: -3, g: 270 },
  { t: at + hun + 0.01, G: [344, 398], th: -6, g: 270, e: ease.out },
  { t: at + 0.85, G: [348, 440], th: -3, g: 270 },
];
const SIGN_KEYS: SignK[] = [
  { t: T_GRAB, ...signGrabBody },
  { t: 10.62, G: addV(signGrabBody.G, [4, 12]), th: signGrabBody.th + 1, g: GRAB_G, e: ease.out },
  { t: 11.15, G: [342, 426], th: -7, g: 270, e: ease.sine },
  { t: 11.45, G: [348, 440], th: -3, g: 270, e: ease.backSoft },
  ...chantSign(CUE.f1, HUN.f1),
  ...chantSign(CUE.f2, HUN.f2),
  { t: 14.75, G: [348, 440], th: -3, g: 270 },
];

/** The sign in body space (before the grab: wherever the resting sign is, seen from the body). */
function signBody(t: number, B: Mat, lean: number): SignPose {
  if (t < T_GRAB) {
    const w = signRestWorld(GRAB_G);
    return { G: apply(inv(B), w.G), th: w.th - lean, g: GRAB_G };
  }
  const [a, b, k] = seg(SIGN_KEYS, t);
  let G = lv(a.G, b.G, k);
  // the closing bob carries the sign along
  const bob = window01(t, T_BOB, 99, 0.4) * 5 * Math.sin((t - T_BOB) * Math.PI * 2 * 1.05 - 0.9);
  G = addV(G, [0, bob]);
  return { G, th: lerp(a.th, b.th, k), g: lerp(a.g, b.g, k) };
}

const signFace = (t: number) => track([{ t: 10.82, v: -1 }, { t: 11.06, v: 1, e: ease.sine }], t);

/* ── the wrap ───────────────────────────────────────────────────────────── */

export const WRAP_SCALE: Vec = [1.06, 0.96];
export const WRAP_AT: Vec = [50, 0];
export const SIGN_AT: Vec = [38, 0];
const T_WRAP = 10.74;
type WrapK = K & { Q: Vec; rho: number };

/* ── arms ───────────────────────────────────────────────────────────────── */

type Target = Vec | { head: Vec } | "SIGN" | "WRAP";
type ArmK = K & { T: Target; pole: Vec; rot: number | null; sx: number; l1: number; l2: number };

const AK_R: Omit<ArmK, "t"> = { T: [318, 668], pole: [261, 347], rot: 0.3, sx: 1, l1: 205, l2: 140 };
const AK_L: Omit<ArmK, "t"> = { T: [818, 662], pole: [959, 400], rot: -26, sx: -1, l1: 135, l2: 140 };
const RL = { l1: 210, l2: 175 };
const LL = { l1: 175, l2: 160 };

const ARM_R: ArmK[] = [
  { t: 0, ...AK_R },
  { t: 0.42, ...AK_R, T: [324, 684] },
  { t: 0.8, T: [236, 436], pole: [110, 470], rot: -80, sx: 1, ...RL, e: ease.inOut },
  { t: 1.08, T: { head: [348, 222] }, pole: [150, 330], rot: -52, sx: 1, ...RL, e: ease.backSoft },
  { t: 3.12, T: { head: [348, 222] }, pole: [150, 330], rot: -52, sx: 1, ...RL },
  { t: 3.6, T: [316, 322], pole: [200, 640], rot: -96, sx: 1, ...RL },
  { t: 3.9, T: [320, 300], pole: [200, 640], rot: -94, sx: 1, ...RL, e: ease.out },
  { t: CUE.b + 0.12, T: [372, 606], pole: [180, 560], rot: 30, sx: 1, ...RL, e: ease.out },
  { t: 4.3, T: [366, 596], pole: [180, 560], rot: 26, sx: 1, ...RL },
  { t: 4.64, T: [258, 556], pole: [420, 840], rot: 18, sx: -1, ...RL, e: ease.backSoft },
  { t: 5.6, T: [262, 568], pole: [420, 840], rot: 14, sx: -1, ...RL },
  { t: 6.45, ...AK_R },
  { t: 10.05, ...AK_R },
  { t: T_GRAB, T: "SIGN", pole: [130, 520], rot: null, sx: 1, ...RL, e: ease.inOut },
  { t: 11.15, T: "SIGN", pole: [160, 780], rot: null, sx: 1, ...RL },
  { t: 99, T: "SIGN", pole: [160, 780], rot: null, sx: 1, ...RL },
];

const jab = (at: number, y: number): ArmK[] => [
  { t: at, T: [880, y], pole: [1010, 640], rot: -90, sx: 1, ...LL, e: ease.snap },
  { t: at + 0.22, T: [884, 420], pole: [1010, 640], rot: -88, sx: 1, ...LL },
];
const WAIT_L: Omit<ArmK, "t"> = { T: [884, 420], pole: [1010, 640], rot: -88, sx: 1, ...LL };
const ARM_L_PRE: ArmK[] = [
  { t: 0, ...AK_L },
  { t: 3.15, ...AK_L },
  { t: 3.6, T: [880, 322], pole: [990, 640], rot: -84, sx: -1, ...LL },
  { t: 3.9, T: [876, 300], pole: [990, 640], rot: -86, sx: -1, ...LL, e: ease.out },
  { t: CUE.b + 0.12, T: [828, 606], pole: [1020, 560], rot: -30, sx: -1, ...LL, e: ease.out },
  { t: 4.3, T: [834, 596], pole: [1020, 560], rot: -26, sx: -1, ...LL },
  { t: 4.64, T: [946, 556], pole: [790, 840], rot: -18, sx: 1, ...LL, e: ease.backSoft },
  { t: 5.6, T: [940, 568], pole: [790, 840], rot: -14, sx: 1, ...LL },
  { t: 6.45, ...AK_L },
  { t: 7.12, ...AK_L },
  { t: 7.46, ...WAIT_L, e: ease.back },
  { t: 8.36, ...WAIT_L },
  ...jab(8.44, 392),
  ...jab(9.04, 398),
  ...jab(9.44, 392),
  { t: 10.05, ...WAIT_L },
  { t: 10.44, T: [655, 602], pole: [850, 780], rot: 4, sx: -1, ...LL, e: ease.inOut },
  { t: 10.72, T: [508, 640], pole: [820, 800], rot: 2, sx: -1, ...LL, e: ease.in },
];

/** Where the hand closes on the wrap inside the coat: the first wrap key. */
const wrapStart = (() => {
  const k = ARM_L_PRE[ARM_L_PRE.length - 1];
  const f = handFrame({ shoulder: S_L, target: k.T as Vec, l1: k.l1, l2: k.l2, pole: k.pole, rot: k.rot as number, sx: k.sx, scale: 1.25 });
  return f.map(WRAP_AT);
})();

const chantWrap = (at: number, hun: number): WrapK[] => [
  { t: at - 0.08, Q: [872, 438], rho: 7 },
  { t: at + 0.02, Q: [870, 402], rho: 3, e: ease.out },
  { t: at + hun - 0.09, Q: [872, 438], rho: 7 },
  { t: at + hun + 0.01, Q: [868, 398], rho: 2, e: ease.out },
  { t: at + 0.85, Q: [872, 438], rho: 7 },
];
const WRAP_KEYS: WrapK[] = [
  { t: T_WRAP, Q: wrapStart, rho: 2 },
  { t: 11.12, Q: [700, 566], rho: -4, e: ease.inOut },
  { t: 11.55, Q: [872, 436], rho: 7, e: ease.backSoft },
  ...chantWrap(CUE.f1, HUN.f1),
  ...chantWrap(CUE.f2, HUN.f2),
  { t: 14.75, Q: [872, 438], rho: 6 },
];

function wrapBody(t: number): { Q: Vec; rho: number } {
  const [a, b, k] = seg(WRAP_KEYS, t);
  let Q = lv(a.Q, b.Q, k);
  const bob = window01(t, T_BOB, 99, 0.4) * 5 * Math.sin((t - T_BOB) * Math.PI * 2 * 1.05 - 0.9);
  Q = addV(Q, [0, bob]);
  return { Q, rho: lerp(a.rho, b.rho, k) };
}

const ARM_L: ArmK[] = [
  ...ARM_L_PRE,
  { t: T_WRAP, T: "WRAP", pole: [820, 790], rot: null, sx: -1, ...LL, e: ease.linear },
  { t: 11.55, T: "WRAP", pole: [1010, 760], rot: null, sx: -1, ...LL },
  { t: 99, T: "WRAP", pole: [1010, 760], rot: null, sx: -1, ...LL },
];

const SHAPE_R: { t: number; v: HandShape }[] = [
  { t: 0, v: "fist" },
  { t: 0.6, v: "relaxed" },
  { t: 0.92, v: "scratch" },
  { t: 3.3, v: "relaxed" },
  { t: 3.46, v: "fist" },
  { t: 4.4, v: "open" },
  { t: 6.12, v: "relaxed" },
  { t: 6.3, v: "fist" },
  { t: 10.12, v: "relaxed" },
  { t: 10.38, v: "grip" },
];
const SHAPE_L: { t: number; v: HandShape }[] = [
  { t: 0, v: "fist" },
  { t: 4.4, v: "open" },
  { t: 6.12, v: "relaxed" },
  { t: 6.3, v: "fist" },
  { t: 7.16, v: "point" },
  { t: 10.18, v: "flat" },
  { t: T_WRAP - 0.01, v: "hold" },
];

export type ArmOut = ArmPose & { shoulder: Vec; hand: HandShape };

function arm(
  keys: ArmK[],
  shapes: { t: number; v: HandShape }[],
  shoulder: Vec,
  t: number,
  H: Mat,
  sign: SignPose,
  wrap: { Q: Vec; rho: number },
  curl: number,
): ArmOut {
  const [a, b, k] = seg(keys, t);
  const pole = lv(a.pole, b.pole, k);
  const l1 = lerp(a.l1, b.l1, k);
  const l2 = lerp(a.l2, b.l2, k);
  // a hand turning over passes edge-on quickly, mid-move, instead of lingering as a sliver
  const sk = a.sx * b.sx < 0 ? Math.min(1, Math.max(0, (k - 0.38) / 0.24)) : k;
  const sx = lerp(a.sx, b.sx, sk * sk * (3 - 2 * sk));
  const propRot = (tg: Target) => (tg === "SIGN" ? sign.th : tg === "WRAP" ? wrap.rho : 0);
  const rotA = a.rot ?? propRot(a.T);
  const rotB = b.rot ?? propRot(b.T);
  const rot = lerp(rotA, rotB, k);
  const base = { shoulder, pole, l1, l2, rot, sx, scale: 1.25 };
  const resolve = (tg: Target): Vec => {
    if (tg === "SIGN") return targetForGrip(base, sign.G, SIGN_AT);
    if (tg === "WRAP") return targetForGrip(base, wrap.Q, WRAP_AT);
    if (Array.isArray(tg)) return tg;
    return apply(H, tg.head);
  };
  const target = lv(resolve(a.T), resolve(b.T), k);
  return { ...base, target, curl, hand: stateAt(shapes, t) };
}

/* ── the face ───────────────────────────────────────────────────────────── */

type EyeK = K & { look: Vec; scale: number; open: number; happy: number; squint: number };
const E0 = { scale: 1, open: 1, happy: 0, squint: 0 };
const EYES: EyeK[] = [
  { t: 0, look: [-5, -7], ...E0 },
  { t: 1.05, look: [-6, -8], ...E0 },
  { t: 2.15, look: [-6, -8], ...E0 },
  { t: 2.4, look: [-2, -10], ...E0 },
  { t: 3.0, look: [-1, -4], ...E0 },
  { t: 3.7, look: [1, 0], ...E0, squint: 0.4 },
  { t: 4.4, look: [1, 0], ...E0, squint: 0.4 },
  { t: 4.65, look: [0, -2], ...E0 },
  { t: 5.7, look: [0, -1], ...E0 },
  { t: 6.4, look: [2, 6], ...E0, open: 0.62 },
  { t: 7.1, look: [2, 6], ...E0, open: 0.6 },
  { t: 7.17, look: [0, 0], ...E0, scale: 1.32, e: ease.snap },
  { t: 7.6, look: [0, 0], ...E0, scale: 1.2 },
  { t: 7.9, look: [-7, 6], ...E0, scale: 1.18 },
  { t: 8.28, look: [-7, 6], ...E0, scale: 1.12 },
  { t: 8.42, look: [0, -2], ...E0, scale: 1.12, e: ease.snap },
  { t: 8.8, look: [0, -1], ...E0, squint: 0.45 },
  { t: 10.05, look: [0, -1], ...E0, squint: 0.45 },
  { t: 10.4, look: [-7, 7], ...E0, squint: 0.3 },
  { t: 10.9, look: [-6, -6], ...E0, squint: 0.2 },
  { t: 11.4, look: [0, -1], ...E0, squint: 0.3 },
  { t: 11.95, look: [0, 0], ...E0, squint: 0.3 },
  { t: 12.2, look: [0, 0], ...E0, happy: 1, e: ease.out },
  { t: 99, look: [0, 0], ...E0, happy: 1 },
];

const BLINKS = [0.35, 3.0, 5.05, 6.1, 9.9, 11.5];
function blink(t: number) {
  let o = 1;
  for (const b of BLINKS) {
    const d = t - b;
    if (d > -0.07 && d < 0.13) o = Math.min(o, d < 0 ? -d / 0.07 : d < 0.034 ? 0 : (d - 0.034) / 0.1);
  }
  return o;
}

type BrowK = K & BrowState;
const BROWS: BrowK[] = [
  { t: 0, raise: 2, inner: 8, arch: 0 },
  { t: 1.2, raise: 4, inner: 10, arch: 2 },
  { t: 2.8, raise: 4, inner: 10, arch: 2 },
  { t: 3.7, raise: -2, inner: -10, arch: 0 },
  { t: CUE.b + 0.12, raise: -4, inner: -14, arch: 0, e: ease.snap },
  { t: 4.4, raise: -2, inner: -10, arch: 0 },
  { t: 4.65, raise: 8, inner: 12, arch: 2 },
  { t: 5.7, raise: 7, inner: 12, arch: 2 },
  { t: 6.4, raise: 0, inner: 10, arch: 0 },
  { t: 7.1, raise: 0, inner: 10, arch: 0 },
  { t: 7.17, raise: 14, inner: 4, arch: 6, e: ease.snap },
  { t: 7.9, raise: 7, inner: -2, arch: 2 },
  { t: 8.3, raise: 7, inner: -2, arch: 2 },
  { t: 8.42, raise: 13, inner: 2, arch: 6, e: ease.snap },
  { t: 8.9, raise: 8, inner: 0, arch: 4 },
  { t: 10.05, raise: 8, inner: 0, arch: 4 },
  { t: 10.45, raise: 4, inner: -6, arch: 2 },
  { t: 11.15, raise: 10, inner: 0, arch: 4 },
  { t: 12.2, raise: 10, inner: 4, arch: 6 },
  { t: 99, raise: 10, inner: 4, arch: 6 },
];

/** The face's resting expression between lines. */
const EXPR: [number, keyof typeof V][] = [
  [0, "hmm"],
  [1.12, "hmm"],
  [2.95, "hmm"],
  [3.75, "grit"],
  [6.2, "rest"],
  [6.4, "O"],
  [6.92, "rest"],
  [7.17, "O"],
  [7.85, "rest"],
  [8.25, "grin"],
  [10.1, "grin"],
  [12.0, "grin"],
  // after the chant: the open laugh of the homepage hero loop (no laugh sound)
  [14.85, "laugh"],
];

function exprMouth(t: number): MouthState {
  const blend = 0.16;
  if (t <= EXPR[0][0]) return V[EXPR[0][1]];
  for (let i = 1; i < EXPR.length; i++) {
    const [t1, v1] = EXPR[i];
    if (t <= t1) {
      const [, v0] = EXPR[i - 1];
      const k = Math.min(1, Math.max(0, (t - (t1 - blend)) / blend));
      let m = mixMouth(V[v0], V[v1], k * k * (3 - 2 * k));
      if (v1 === "O" || v0 === "O") m = { ...m, open: m.open * 0.55, w: m.w * 0.9 };
      return m;
    }
  }
  return V[EXPR[EXPR.length - 1][1]];
}

const MOOD: Record<LineId, (m: MouthState) => MouthState> = {
  a: (m) => m,
  // frustrated: corners down, less tongue, the lower teeth show as if clenched
  b: (m) => ({
    ...m,
    smile: m.smile - 11,
    tongue: m.tongue * 0.35,
    teethLow: Math.max(m.teethLow, 0.6 * m.teeth),
    round: Math.min(1, m.round + 0.12),
  }),
  c: (m) => ({ ...m, open: m.open * 1.1 }),
  d: (m) => ({ ...m, smile: m.smile + 5 }),
  e: (m) => ({ ...m, smile: m.smile + 5, open: m.open * 1.05 }),
  f1: (m) => ({ ...m, smile: m.smile + 6, open: m.open * 1.15, w: m.w * 1.06 }),
  f2: (m) => ({ ...m, smile: m.smile + 6, open: m.open * 1.15, w: m.w * 1.06 }),
};

function mouth(t: number): MouthState {
  let m = exprMouth(t);
  for (const id of Object.keys(CUE) as LineId[]) {
    const s = CUE[id];
    const d = LINES[id].dur;
    const w = window01(t, s - 0.05, s + d + 0.02, 0.06);
    if (w > 0) m = mixMouth(m, MOOD[id](lipAt(id, t - s + 0.033)), w);
  }
  return m;
}

/* ── speech balloons (screen space) ─────────────────────────────────────── */

export type BalloonSpec = {
  line: LineId;
  /** lines whose words fill this balloon (the chant balloon keeps one text) */
  x: number;
  y: number;
  w: number;
  h: number;
  font: number;
  breaks: number[];
  spiky?: boolean;
  from: number;
  to: number;
  upper?: boolean;
};

export const BALLOONS: BalloonSpec[] = [
  { line: "a", x: 690, y: 64, w: 370, h: 214, font: 44, breaks: [3, 6], from: CUE.a - 0.12, to: 3.45 },
  { line: "b", x: 668, y: 14, w: 404, h: 270, font: 36, breaks: [2, 4, 6], spiky: true, from: CUE.b - 0.06, to: 6.4 },
  { line: "c", x: 730, y: 70, w: 290, h: 150, font: 54, breaks: [], from: CUE.c - 0.1, to: 8.22 },
  { line: "d", x: 690, y: 36, w: 370, h: 214, font: 44, breaks: [2, 5], from: CUE.d - 0.06, to: 10.45 },
  { line: "e", x: 672, y: 34, w: 380, h: 200, font: 50, breaks: [1], from: CUE.e - 0.08, to: 12.02, upper: false },
  { line: "f1", x: 640, y: 28, w: 392, h: 296, font: 64, breaks: [1, 2], from: CUE.f1 - 0.08, to: 99, upper: true },
];

/* ── the idea bulb ──────────────────────────────────────────────────────── */

function bulb(t: number) {
  const s = track(
    [
      { t: 8.3, v: 0 },
      { t: 8.46, v: 1.08, e: ease.back },
      { t: 8.6, v: 1 },
      { t: 9.9, v: 1 },
      { t: 10.12, v: 0, e: ease.in },
    ],
    t,
  );
  const glow = track(
    [
      { t: 8.4, v: 0 },
      { t: 8.46, v: 1, e: ease.snap },
      { t: 9.9, v: 1 },
      { t: 10.05, v: 0 },
    ],
    t,
  );
  const float = 4 * Math.sin((t - 8.3) * Math.PI * 2 * 0.9);
  return { s, glow, at: [286, 150 + float] as Vec };
}

/* ── everything at time t ───────────────────────────────────────────────── */

export function poseAt(t: number) {
  const cam = camera(t);
  const { B, lean } = body(t);
  const H = head(t);
  const sign = signBody(t, B, lean);
  const wrap = wrapBody(t);
  const scratch = window01(t, 1.02, 3.12, 0.12);
  const curl = scratch * (0.5 + 0.5 * Math.sin((t - 1.0) * Math.PI * 2 * 4.2));
  const armR = arm(ARM_R, SHAPE_R, S_R, t, H, sign, wrap, curl);
  // the scratching hand rubs to and fro along the turban
  if (scratch > 0) {
    const r = (armR.rot * Math.PI) / 180;
    const w = 6 * scratch * Math.sin((t - 1.0) * Math.PI * 2 * 4.2 + 0.8);
    armR.target = addV(armR.target, [Math.cos(r) * w, Math.sin(r) * w]);
  }
  const armL = arm(ARM_L, SHAPE_L, S_L, t, H, sign, wrap, 0);
  const eyesK = seg(EYES, t);
  const [ea, eb, ek] = eyesK;
  const eyes: EyeState = {
    look: lv(ea.look, eb.look, ek),
    scale: lerp(ea.scale, eb.scale, ek),
    open: lerp(ea.open, eb.open, ek) * (t > 12.1 ? 1 : blink(t)),
    happy: lerp(ea.happy, eb.happy, ek),
    squint: lerp(ea.squint, eb.squint, ek),
  };
  const [ba, bb, bk] = seg(BROWS, t);
  const brows: BrowState = {
    raise: lerp(ba.raise, bb.raise, bk),
    inner: lerp(ba.inner, bb.inner, bk),
    arch: lerp(ba.arch, bb.arch, bk),
  };
  return {
    t,
    cam,
    B,
    lean,
    H,
    sign: { ...sign, face: signFace(t), held: t >= T_GRAB },
    wrap: { ...wrap, held: t >= T_WRAP },
    armR,
    armL,
    /** hands drawn again above the head while they are in front of it */
    overR: window01(t, 0.7, 4.5, 0.001) > 0.5 || t > 10.9,
    overL: window01(t, 3.4, 4.5, 0.001) > 0.5,
    /** the left arm slips under the coat's front edge */
    lapel: t > 10.4 && t < 11.25,
    eyes,
    brows,
    mouth: mouth(t),
    bulb: bulb(t),
    fade: track([{ t: 0, v: 0 }, { t: 0.3, v: 1, e: ease.sine }], t),
  };
}

export type Pose = ReturnType<typeof poseAt>;
export { track2 };
