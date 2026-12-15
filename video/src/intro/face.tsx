import React from "react";

import { chaikin, mul, resample, ribbonPath, smoothClosed, smoothOpen } from "./geom";
import { lerp, type Vec } from "./motion";
import { C } from "./palette";

/* All face parts are drawn in the source picture's pixel space, on the head layer. */

export const EYE_L: Vec = [561, 207]; // the near eye (viewer's left)
export const EYE_R: Vec = [627, 189]; // the far eye, half tucked behind the nose
export const MOUTH: Vec = [604, 281]; // centre of the mouth's top edge, under the moustache

export type EyeState = {
  /** 1 open, 0 shut (a blink) */
  open: number;
  /** 0 round open eyes, 1 the happy closed arcs of the original drawing */
  happy: number;
  /** size multiplier (surprise pops them) */
  scale: number;
  /** gaze offset in px */
  look: Vec;
  /** squint from below (a grin pushes the cheeks up), 0..1 */
  squint: number;
};

function Eye({ c, rx, ry, s, flipArc }: { c: Vec; rx: number; ry: number; s: EyeState; flipArc?: boolean }) {
  const k = s.scale;
  const cx = c[0] + s.look[0];
  const cy = c[1] + s.look[1];
  const openK = Math.max(0, Math.min(1, s.open)) * (1 - s.happy);
  const happyK = s.happy;
  const els: React.ReactNode[] = [];
  if (openK > 0.12) {
    // an oval whose top and bottom close towards the middle; a squint flattens the bottom
    const h = ry * k * openK;
    const w = rx * k;
    const bot = h * (1 - 0.45 * s.squint);
    const d = smoothClosed(
      [
        [cx - w, cy + (bot - h) * 0.3],
        [cx - w * 0.7, cy - h * 0.82],
        [cx, cy - h],
        [cx + w * 0.7, cy - h * 0.82],
        [cx + w, cy + (bot - h) * 0.3],
        [cx + w * 0.7, cy + bot * 0.8],
        [cx, cy + bot],
        [cx - w * 0.7, cy + bot * 0.8],
      ],
      1,
    );
    els.push(<path key="eye" d={d} fill={C.ink} />);
    if (openK > 0.5) {
      const g = Math.min(1, (openK - 0.5) / 0.3);
      els.push(<ellipse key="glint" cx={cx + w * 0.3} cy={cy - h * 0.42} rx={w * 0.3 * g} ry={w * 0.34 * g} fill={C.white} />);
    }
  } else if (happyK < 0.5) {
    // shut: a short lid line
    els.push(
      <path
        key="lid"
        d={smoothOpen([
          [cx - rx * k * 1.05, cy + 1],
          [cx, cy + 4],
          [cx + rx * k * 1.05, cy + 1],
        ])}
        fill="none"
        stroke={C.ink}
        strokeWidth={6.5}
        strokeLinecap="round"
      />,
    );
  }
  if (happyK > 0.02) {
    // happy: an upturned arc (∩), drawn as a tapered stroke
    const w = rx * k * 1.45;
    const lift = ry * 0.75 * k;
    const pts = resample(
      chaikin(
        [
          [cx - w, cy + lift * 0.45],
          [cx - w * 0.2, cy - lift * 0.55],
          [cx + w * 0.35, cy - lift * 0.5],
          [cx + w, cy + lift * 0.4],
        ],
        3,
      ),
      24,
    );
    const pts2 = flipArc ? pts.slice().reverse() : pts;
    els.push(
      <path
        key="happy"
        d={ribbonPath(pts2, (t) => 3 + 5.5 * Math.sin(Math.PI * t))}
        fill={C.ink}
        opacity={Math.min(1, happyK * 1.6)}
      />,
    );
  }
  return <g>{els}</g>;
}

/** The near eye is drawn here; the far eye separately, under the nose layer. */
export function EyeNear({ s }: { s: EyeState }) {
  return <Eye c={EYE_L} rx={12} ry={17} s={s} />;
}
export function EyeFar({ s }: { s: EyeState }) {
  return <Eye c={EYE_R} rx={10} ry={15} s={{ ...s, look: mul(s.look, 0.85) }} />;
}

export type BrowState = {
  /** px up (negative = down) */
  raise: number;
  /** inner ends: + up (worried / sad), - down (cross / determined) */
  inner: number;
  /** extra arch in the middle */
  arch: number;
};

function brow(a: Vec, m: Vec, b: Vec, innerAtEnd: "a" | "b", st: BrowState, thick: number) {
  const up = (p: Vec, k: number): Vec => [p[0], p[1] - st.raise - k];
  const ia = innerAtEnd === "a" ? st.inner : 0;
  const ib = innerAtEnd === "b" ? st.inner : 0;
  const pts = resample(chaikin([up(a, ia), up(m, st.arch), up(b, ib)], 3), 28);
  return ribbonPath(pts, (t) => 4 + thick * Math.sin(Math.PI * (0.12 + t * 0.8)));
}

export function Brows({ s }: { s: BrowState }) {
  // near brow runs left to right, its inner end on the right (towards the nose)
  const near = brow([514, 182], [550, 164], [590, 166], "b", s, 13);
  const far = brow([603, 160], [626, 149], [649, 154], "a", { ...s, raise: s.raise * 0.9 }, 10);
  return (
    <g fill={C.ink}>
      <path d={near} />
      <path d={far} />
    </g>
  );
}

/* ── the mouth ──────────────────────────────────────────────────────────────
 * A shape under the moustache: its top edge hangs from the moustache line, the
 * jaw drops the bottom edge. Visemes are named mixes of these parameters.
 */
export type MouthState = {
  /** half width */
  w: number;
  /** how far the bottom edge drops below the top edge */
  open: number;
  /** corners up (+) or down (-) */
  smile: number;
  /** 0 a D-shape (wide laugh), 1 an oval (oh / oo) */
  round: number;
  /** upper teeth showing, 0..1 */
  teeth: number;
  /** lower teeth showing (ee, ss), 0..1 */
  teethLow: number;
  /** tongue showing, 0..1 */
  tongue: number;
  /** tongue tip up behind the teeth (l, t, d, n, th), 0..1 */
  tongueUp: number;
};

export const V: Record<string, MouthState> = {
  // closed lips: m, b, p
  M: { w: 30, open: 0, smile: 2, round: 0, teeth: 0, teethLow: 0, tongue: 0, tongueUp: 0 },
  // resting, a breath open
  rest: { w: 32, open: 5, smile: 3, round: 0, teeth: 0.2, teethLow: 0, tongue: 0, tongueUp: 0 },
  // ah: a (father), u (cup), the big open
  A: { w: 44, open: 52, smile: 4, round: 0.1, teeth: 0.75, teethLow: 0, tongue: 0.8, tongueUp: 0 },
  // eh, ae: open and wide
  E: { w: 46, open: 30, smile: 6, round: 0, teeth: 0.9, teethLow: 0.3, tongue: 0.5, tongueUp: 0 },
  // ee, i: wide, teeth together
  I: { w: 48, open: 16, smile: 10, round: 0, teeth: 1, teethLow: 0.9, tongue: 0, tongueUp: 0 },
  // oh
  O: { w: 26, open: 40, smile: 0, round: 1, teeth: 0.3, teethLow: 0, tongue: 0.5, tongueUp: 0 },
  // oo, w
  U: { w: 17, open: 22, smile: 0, round: 1, teeth: 0, teethLow: 0, tongue: 0.2, tongueUp: 0 },
  // f, v: lower lip under the upper teeth
  F: { w: 36, open: 10, smile: 2, round: 0, teeth: 1, teethLow: 0, tongue: 0, tongueUp: 0 },
  // l, t, d, n, th: a little open, tongue up
  L: { w: 38, open: 24, smile: 4, round: 0, teeth: 0.8, teethLow: 0.2, tongue: 0.4, tongueUp: 1 },
  // s, z, ch, j, sh: teeth together, a bit wide
  S: { w: 40, open: 11, smile: 5, round: 0.2, teeth: 1, teethLow: 1, tongue: 0, tongueUp: 0 },
  // k, g, ng, h: like a small ah
  K: { w: 38, open: 26, smile: 3, round: 0, teeth: 0.7, teethLow: 0.2, tongue: 0.6, tongueUp: 0 },
  // r
  R: { w: 26, open: 20, smile: 1, round: 0.7, teeth: 0.5, teethLow: 0, tongue: 0.4, tongueUp: 0.3 },
  // the original drawing's laugh
  laugh: { w: 58, open: 74, smile: 10, round: 0, teeth: 1, teethLow: 0, tongue: 1, tongueUp: 0 },
  // a closed-mouth grin
  grin: { w: 46, open: 0, smile: 14, round: 0, teeth: 0, teethLow: 0, tongue: 0, tongueUp: 0 },
  // a grimace (damn it): wide, teeth clenched, corners down
  grit: { w: 50, open: 18, smile: -8, round: 0, teeth: 1, teethLow: 1, tongue: 0, tongueUp: 0 },
  // a pout / hmm
  hmm: { w: 22, open: 0, smile: -5, round: 0.5, teeth: 0, teethLow: 0, tongue: 0, tongueUp: 0 },
};

export function mixMouth(a: MouthState, b: MouthState, k: number): MouthState {
  const o = {} as MouthState;
  (Object.keys(a) as (keyof MouthState)[]).forEach((key) => {
    o[key] = lerp(a[key], b[key], k);
  });
  return o;
}

export function Mouth({ s, id, at = MOUTH }: { s: MouthState; id: string; at?: Vec }) {
  const [cx, cy] = at;
  const w = s.w;
  const open = Math.max(0, s.open);
  const cornerY = cy + 6 - s.smile;
  if (open < 3) {
    // closed: a single curved line, corners lifted by the smile
    const d = smoothOpen([
      [cx - w, cornerY],
      [cx - w * 0.5, cy + 4 + s.smile * 0.25],
      [cx, cy + 5 + s.smile * 0.35],
      [cx + w * 0.5, cy + 4 + s.smile * 0.25],
      [cx + w, cornerY],
    ]);
    const t = Math.min(1, open / 3);
    return (
      <g>
        <path d={d} fill="none" stroke={C.ink} strokeWidth={7.5} strokeLinecap="round" />
        {/* corner dimples on a smile */}
        {s.smile > 8 ? (
          <g fill="none" stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" opacity={Math.min(1, (s.smile - 8) / 4) * (1 - t)}>
            <path d={smoothOpen([[cx - w - 7, cornerY - 7], [cx - w - 2, cornerY - 1], [cx - w - 5, cornerY + 6]])} />
            <path d={smoothOpen([[cx + w + 7, cornerY - 7], [cx + w + 2, cornerY - 1], [cx + w + 5, cornerY + 6]])} />
          </g>
        ) : null}
      </g>
    );
  }
  // open: top edge under the moustache, bottom edge dropped by `open`
  const r = s.round;
  const topMid = cy - 2 - r * open * 0.15;
  const botMid = cy + open;
  const pts: Vec[] = [
    [cx - w, cornerY + r * open * 0.35],
    [cx - w * 0.6, lerp(cy + 1, topMid + open * 0.08, r)],
    [cx, topMid],
    [cx + w * 0.6, lerp(cy + 1, topMid + open * 0.08, r)],
    [cx + w, cornerY + r * open * 0.35],
    [cx + w * lerp(0.75, 0.7, r), lerp(cy + open * 0.72, cy + open * 0.78, r)],
    [cx, botMid],
    [cx - w * lerp(0.75, 0.7, r), lerp(cy + open * 0.72, cy + open * 0.78, r)],
  ];
  const d = smoothClosed(pts, 1);
  const clip = `mouth-${id}`;
  const teethH = 13 * s.teeth;
  const lowH = 11 * s.teethLow;
  const tongueH = Math.min(open * 0.55, 30) * s.tongue;
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={C.mouth} stroke={C.ink} strokeWidth={14} strokeLinejoin="round" />
      <path d={d} fill={C.mouth} />
      <g clipPath={`url(#${clip})`}>
        {/* a darker throat */}
        <ellipse cx={cx} cy={cy + open * 0.5} rx={w * 0.55} ry={open * 0.32} fill={C.mouthDeep} />
        {tongueH > 1 ? (
          <g>
            <ellipse cx={cx + 3} cy={botMid - tongueH * 0.3} rx={w * 0.62} ry={tongueH * 0.85} fill={C.tongue} />
            <path
              d={smoothOpen([
                [cx - w * 0.2, botMid - tongueH * 0.65],
                [cx + 3, botMid - tongueH * 0.35],
                [cx + w * 0.25, botMid - tongueH * 0.62],
              ])}
              fill="none"
              stroke={C.tongueShade}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          </g>
        ) : null}
        {s.tongueUp > 0.05 ? (
          <ellipse cx={cx + 2} cy={cy + teethH + 4 + (1 - s.tongueUp) * 10} rx={w * 0.4} ry={9 * s.tongueUp} fill={C.tongue} />
        ) : null}
        {teethH > 0.5 ? <rect x={cx - w * 1.2} y={cy - 20} width={w * 2.4} height={20 + teethH} rx={6} fill={C.teeth} /> : null}
        {lowH > 0.5 ? <rect x={cx - w * 1.2} y={botMid - lowH} width={w * 2.4} height={lowH + 20} rx={6} fill={C.teeth} /> : null}
      </g>
      <path d={d} fill="none" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
}
