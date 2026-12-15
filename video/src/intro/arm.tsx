import React from "react";

import { add, chaikin, ikPole, len, mul, norm, perp, resample, ribbonPath, smoothOpen, sub } from "./geom";
import type { Vec } from "./motion";
import { C, STROKE } from "./palette";
import { SvgImage } from "./svgimage";

/* ── hands ──────────────────────────────────────────────────────────────────
 * Drawn in the hand's own frame: the wrist at the origin, +x pointing out of
 * the cuff towards the fingertips, +y towards the little finger. A hand is a
 * union of primitives drawn "outline under, fill on top", so overlapping parts
 * merge into one silhouette; finger separations are crease strokes on top.
 */
type Prim =
  | { k: "e"; c: Vec; rx: number; ry: number; r?: number }
  | { k: "c"; a: Vec; b: Vec; w: number };

export type HandShape = "fist" | "grip" | "hold" | "open" | "point" | "scratch" | "flat" | "relaxed";

type HandDef = {
  /** palm and everything behind a held prop */
  back: Prim[];
  /** fingers in front of a held prop */
  front?: Prim[];
  creases?: string[];
  frontCreases?: string[];
  /** the thumb, outlined on its own and drawn last */
  thumb?: Prim[];
};

const HAND_SW = 8;
const wrist: Prim = { k: "c", a: [-14, 0], b: [8, 0], w: 44 };

const cap = (a: Vec, b: Vec, w: number): Prim => ({ k: "c", a, b, w });
const ell = (c: Vec, rx: number, ry: number, r?: number): Prim => ({ k: "e", c, rx, ry, r });
const line = (a: Vec, b: Vec) => `M${a[0]},${a[1]} L${b[0]},${b[1]}`;

/** `curl` 0..1 animates the scratching fingers. */
function handDef(shape: HandShape, curl = 0): HandDef {
  switch (shape) {
    case "fist":
      // knuckles forward, thumb lying along the top
      return {
        back: [
          wrist,
          ell([28, 2], 31, 31),
          ell([57, -19], 12, 12),
          ell([61, -5], 12.5, 12.5),
          ell([60, 9], 12.5, 12.5),
          ell([55, 22], 11.5, 11.5),
        ],
        creases: [line([70, -12], [56, -11.5]), line([73, 2], [58, 2]), line([71, 16], [57, 15.5])],
        thumb: [cap([20, -26], [50, -27], 18)],
      };
    case "grip":
    case "hold": {
      // closed round a pole (grip) or a wrap (hold) that runs along y
      const reach = shape === "hold" ? 16 : 0;
      const ys = [-21, -7, 7, 21];
      return {
        back: [wrist, ell([24, 0], 27, 32)],
        front: ys.map((y, i) => cap([28, y], [54 + reach - (i === 3 ? 4 : 0), y], i === 3 ? 15.5 : 17)),
        frontCreases: [-14, 0, 14].map((y) => line([36, y], [56 + reach, y])),
        thumb: [cap([12, -28], [42 + reach * 0.6, -35], 17)],
      };
    }
    case "open":
      // a shrug: palm open, fingers spread a little
      return {
        back: [
          wrist,
          ell([30, 0], 31, 30),
          cap([50, -18], [90, -30], 18),
          cap([54, -4], [98, -8], 18),
          cap([53, 10], [94, 15], 18),
          cap([48, 22], [80, 33], 16),
          cap([16, -24], [36, -50], 18),
        ],
      };
    case "relaxed":
      // hanging easy: fingers together and a little curled
      return {
        back: [
          wrist,
          ell([30, 1], 31, 30),
          cap([50, -16], [84, -19], 18),
          cap([53, -2], [90, 0], 18),
          cap([51, 12], [86, 17], 18),
          cap([46, 24], [76, 31], 16),
        ],
        creases: [line([84, -10], [64, -9]), line([86, 8], [66, 6]), line([78, 24], [62, 20])],
        thumb: [cap([16, -24], [44, -38], 18)],
      };
    case "flat":
      // a flat hand sliding into the coat
      return {
        back: [
          wrist,
          ell([30, 2], 31, 29),
          cap([40, -13], [88, -13], 22),
          cap([40, 4], [92, 4], 22),
          cap([40, 19], [84, 20], 19),
        ],
        creases: [line([62, -4], [90, -4]), line([62, 12], [86, 12])],
        thumb: [cap([16, -24], [44, -31], 18)],
      };
    case "point":
      // index finger up, the rest curled, thumb over the middle finger
      return {
        back: [
          wrist,
          ell([28, 2], 31, 31),
          cap([48, -19], [100, -23], 19),
          ell([60, -2], 12.5, 12.5),
          ell([59, 11], 12.5, 12.5),
          ell([54, 23], 11, 11),
        ],
        creases: [line([71, 4], [57, 4]), line([69, 17], [55, 16.5])],
        thumb: [cap([28, -4], [56, 2], 17)],
      };
    case "scratch": {
      // a loose claw; curl bends the fingers at the middle joint
      const b = 0.35 + 0.65 * curl;
      const tip = (x: number, y: number): Vec => [x + 18 - 10 * b, y + 4 + 16 * b];
      const fingers: [Vec, Vec][] = [
        [[50, -16], [74, -19]],
        [[53, -2], [79, -2]],
        [[51, 12], [76, 14]],
        [[46, 24], [67, 28]],
      ];
      return {
        back: [
          wrist,
          ell([28, 2], 31, 30),
          ...fingers.flatMap(([a, m], i) => [cap(a, m, i === 3 ? 16 : 18), cap(m, tip(m[0], m[1]), i === 3 ? 15 : 17)]),
        ],
        creases: [line([74, -11], [60, -10]), line([77, 6], [62, 5]), line([72, 20], [58, 18])],
        thumb: [cap([16, -24], [42, -38], 18)],
      };
    }
  }
}

function primEl(p: Prim, outline: boolean, fill: string, key: string) {
  if (p.k === "e") {
    const tr = p.r ? `rotate(${p.r} ${p.c[0]} ${p.c[1]})` : undefined;
    return (
      <ellipse
        key={key}
        cx={p.c[0]}
        cy={p.c[1]}
        rx={p.rx}
        ry={p.ry}
        transform={tr}
        fill={outline ? C.ink : fill}
        stroke={outline ? C.ink : undefined}
        strokeWidth={outline ? HAND_SW * 2 : undefined}
      />
    );
  }
  return (
    <line
      key={key}
      x1={p.a[0]}
      y1={p.a[1]}
      x2={p.b[0]}
      y2={p.b[1]}
      stroke={outline ? C.ink : fill}
      strokeWidth={outline ? p.w + HAND_SW * 2 : p.w}
      strokeLinecap="round"
    />
  );
}

/** Prims as one merged silhouette: all outlines, then all fills. */
function Merged({ prims, fill }: { prims: Prim[]; fill: string }) {
  return (
    <g>
      {prims.map((p, i) => primEl(p, true, fill, `o${i}`))}
      {prims.map((p, i) => primEl(p, false, fill, `f${i}`))}
    </g>
  );
}

function Creases({ d }: { d?: string[] }) {
  if (!d?.length) return null;
  return (
    <g fill="none" stroke={C.ink} strokeWidth={4.5} strokeLinecap="round">
      {d.map((p, i) => (
        <path key={i} d={p} />
      ))}
    </g>
  );
}

export type HandProps = {
  shape: HandShape;
  curl?: number;
  id: string;
  /** "back": palm and everything behind a held prop; "front": the fingers and thumb in front of it */
  part?: "all" | "back" | "front";
  /** content drawn between the palm and the fingers, in hand space (used by the sheets) */
  held?: React.ReactNode;
};

export function Hand({ shape, curl = 0, id, part = "all", held }: HandProps) {
  const def = handDef(shape, curl);
  const fill = `url(#skin-${id})`;
  const back = part !== "front";
  const front = part !== "back";
  return (
    <g>
      <defs>
        <linearGradient id={`skin-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="-36" x2="0" y2="40">
          <stop offset="0" stopColor={C.skinLight} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinShade} />
        </linearGradient>
      </defs>
      {back ? <Merged prims={def.back} fill={fill} /> : null}
      {back ? <Creases d={def.creases} /> : null}
      {held}
      {front && def.front ? <Merged prims={def.front} fill={fill} /> : null}
      {front ? <Creases d={def.frontCreases} /> : null}
      {front && def.thumb ? <Merged prims={def.thumb} fill={fill} /> : null}
    </g>
  );
}

/* ── the sleeve ───────────────────────────────────────────────────────────── */

export type ArmPose = {
  target: Vec;
  /** the elbow bends towards this point's side of the shoulder→hand line */
  pole: Vec;
  l1: number;
  l2: number;
  /** the hand's rotation in the world, degrees (0 = fingers pointing +x, thumb up) */
  rot: number;
  /** the hand's turn about its own long axis: 1 as drawn, -1 mirrored (thumb still up), 0 edge-on */
  sx: number;
  scale: number;
  curl: number;
};

export type ArmProps = ArmPose & {
  id: string;
  shoulder: Vec;
  hand: HandShape;
  /** a prop held in the hand, drawn between palm and fingers at the grip point, turned `rot` in the world */
  heldProp?: { node: React.ReactNode; at: Vec; rot: number };
  /** sleeve widths at shoulder, elbow, cuff */
  widths?: [number, number, number];
  /** which side of the sleeve is in shadow: +1 or -1 */
  shadeSide?: number;
  /** clip applied to the hand only (fingers slipping under the coat) */
  handClip?: string;
  /** "hand" draws only the hand (an overlay above the head) */
  part?: "all" | "hand";
};

/** The hand's frame: wrist origin, and any hand-space point mapped to the world. */
export function handFrame(p: Pick<ArmProps, "shoulder" | "target" | "l1" | "l2" | "pole" | "rot" | "sx" | "scale">) {
  const { E, W } = ikPole(p.shoulder, p.target, p.l1, p.l2, p.pole);
  const fore = norm(sub(W, E));
  const origin = sub(W, mul(fore, 14));
  const r = (p.rot * Math.PI) / 180;
  const map = (at: Vec): Vec => {
    const lx = at[0] * p.scale * p.sx;
    const ly = at[1] * p.scale;
    return [origin[0] + lx * Math.cos(r) - ly * Math.sin(r), origin[1] + lx * Math.sin(r) + ly * Math.cos(r)];
  };
  return { origin, E, W, fore, map };
}

/** The wrist target that puts hand-space point `at` on world point `grip` (a few fixed-point steps). */
export function targetForGrip(p: Omit<Parameters<typeof handFrame>[0], "target">, grip: Vec, at: Vec): Vec {
  let T: Vec = grip;
  for (let i = 0; i < 4; i++) {
    const f = handFrame({ ...p, target: T });
    const got = f.map(at);
    T = [T[0] + grip[0] - got[0], T[1] + grip[1] - got[1]];
  }
  return T;
}

export function Arm(props: ArmProps) {
  const S = props.shoulder;
  const { E, W, fore, origin, map } = handFrame(props);
  const [ws, we, ww] = props.widths ?? [104, 100, 98];
  const up = norm(sub(E, S));
  const L1 = len(sub(E, S));
  const L2 = len(sub(W, E));
  const kE = L1 / Math.max(1e-6, L1 + L2);
  const width = (k: number) => {
    const base = k < kE ? ws + (we - ws) * (k / kE) : we + (ww - we) * ((k - kE) / (1 - kE));
    const flare = k > 0.86 ? ((k - 0.86) / 0.14) ** 2 * 10 : 0;
    return base + flare;
  };
  const N = 72;
  const pts = resample(chaikin([S, E, W], 4), N);
  const body = ribbonPath(pts, width);
  const side = props.shadeSide ?? 1;
  const shadeLine = pts.map((p, i) => {
    const t = norm(sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]));
    return add(p, mul(perp(t), side * width(i / (N - 1)) * 0.36));
  });
  const shade = ribbonPath(shadeLine, (k) => width(k) * 0.3);

  // elbow creases: tapered strokes fanning out of the inside of the bend
  const insideRaw = add(mul(up, -1), fore);
  const inside = norm(insideRaw);
  const cosT = Math.max(-1, Math.min(1, -(up[0] * fore[0] + up[1] * fore[1])));
  const theta = Math.acos(cosT); // the angle at the elbow; pi = straight
  const bendK = Math.max(0, Math.min(1, (Math.PI * 0.82 - theta) / (Math.PI * 0.4)));
  const creases: string[] = [];
  if (bendK > 0.02 && len(insideRaw) > 0.05) {
    // folds start on the inner edge of the bend and run most of the way across the sleeve
    const out = mul(inside, -1);
    const along = perp(inside);
    for (const [off, deg, l, wmax] of [
      [-17, -10, 0.55, 5.5],
      [0, 0, 0.7, 6.5],
      [17, 10, 0.5, 5.5],
    ] as const) {
      const start = add(add(E, mul(inside, we * 0.62)), mul(along, off));
      const r = (deg * Math.PI) / 180;
      const d: Vec = [out[0] * Math.cos(r) - out[1] * Math.sin(r), out[0] * Math.sin(r) + out[1] * Math.cos(r)];
      const L = we * (0.12 + l) * bendK;
      const tip = add(start, mul(d, L));
      const mid = add(add(start, mul(d, L * 0.5)), mul(perp(d), L * 0.1));
      const curve = resample(chaikin([start, mid, tip], 3), 18);
      creases.push(ribbonPath(curve, (k) => wmax * (1 - k) ** 0.8 + 0.5));
    }
  }

  // the hand: palm, then a held prop (in world space), then the fingers in front of it
  const sxv = Math.abs(props.sx) < 0.04 ? 0.04 * Math.sign(props.sx || 1) : props.sx;
  const handT = `translate(${origin[0].toFixed(2)} ${origin[1].toFixed(2)}) rotate(${props.rot.toFixed(2)}) scale(${(
    props.scale * sxv
  ).toFixed(4)} ${props.scale.toFixed(4)})`;
  const hp = props.heldProp;
  const grip = hp ? map(hp.at) : null;
  const hand = (
    <g clipPath={props.handClip}>
      <g transform={handT}>
        <Hand shape={props.hand} curl={props.curl} id={props.id} part={hp ? "back" : "all"} />
      </g>
      {hp && grip ? (
        <g transform={`translate(${grip[0].toFixed(2)} ${grip[1].toFixed(2)}) rotate(${hp.rot.toFixed(2)})`}>{hp.node}</g>
      ) : null}
      {hp ? (
        <g transform={handT}>
          <Hand shape={props.hand} curl={props.curl} id={`${props.id}f`} part="front" />
        </g>
      ) : null}
    </g>
  );

  if (props.part === "hand") return hand;
  const id = `arm-${props.id}`;
  const capR = ws / 2;
  return (
    <g>
      <defs>
        {/* near the shoulder the sleeve's outline is hidden over the torso, so the sleeve grows out of the coat */}
        <radialGradient id={`${id}-zone`} gradientUnits="userSpaceOnUse" cx={S[0]} cy={S[1]} r={ws * 1.05}>
          <stop offset="0.55" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <mask id={`${id}-zonemask`} maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={8000} height={8000}>
          <rect x={-4000} y={-4000} width={8000} height={8000} fill={`url(#${id}-zone)`} />
        </mask>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={8000} height={8000}>
          <rect x={-4000} y={-4000} width={8000} height={8000} fill="#fff" />
          <g mask={`url(#${id}-zonemask)`}>
            <SvgImage name="body_interior" />
          </g>
        </mask>
        <clipPath id={`${id}-clip`}>
          <path d={body} />
          <circle cx={S[0]} cy={S[1]} r={capR} />
        </clipPath>
      </defs>
      {hand}
      <g mask={`url(#${id}-mask)`} fill="none" stroke={C.ink} strokeWidth={STROKE * 2} strokeLinejoin="round">
        <path d={body} />
        <circle cx={S[0]} cy={S[1]} r={capR} />
      </g>
      <circle cx={S[0]} cy={S[1]} r={capR} fill={C.coat} />
      <path d={body} fill={C.coat} />
      <g clipPath={`url(#${id}-clip)`}>
        <path d={shade} fill={C.coatShade} opacity={0.6} />
        {creases.map((d, i) => (
          <path key={i} d={d} fill={C.ink} />
        ))}
      </g>
    </g>
  );
}
