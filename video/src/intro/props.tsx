import React from "react";

import { smoothClosed, smoothOpen } from "./geom";
import type { Vec } from "./motion";
import { C } from "./palette";

const OUT = 7; // prop outline

/* ── the sign ───────────────────────────────────────────────────────────────
 * Local frame: origin on the stick at the board's bottom edge, the board above
 * it (-y) and `below` px of stick under it. `face` is the board's turn about the
 * stick: 1 shows the lettered front, -1 the cardboard back, 0 edge-on.
 * `part` "stick" draws only the stick from `from` downwards (the piece in front
 * of the body, under the holding hand).
 */
export const SIGN = {
  boardW: 330,
  boardH: 250,
  /** stick poking out above the board */
  stickAbove: 34,
  stickW: 24,
};

export function Sign({ face, id, below, part = "all", from = 0 }: { face: number; id: string; below: number; part?: "all" | "stick"; from?: number }) {
  const { boardW: w, boardH: h, stickAbove, stickW } = SIGN;
  const top = -h;
  const g = 0;
  const stickBelow = below;
  const front = face >= 0;
  const k = Math.max(0.02, Math.abs(face));
  const y0 = part === "stick" ? from : top - stickAbove;
  const stick = (
    <g>
      <rect
        x={-stickW / 2}
        y={y0}
        width={stickW}
        height={stickBelow - y0}
        rx={part === "stick" ? 0 : stickW / 2}
        fill={C.wood}
        stroke={C.ink}
        strokeWidth={OUT}
      />
      {/* grain */}
      <path
        d={`${part === "stick" ? "" : `M${-3},${top - stickAbove + 18} L${-4},${top + h * 0.6} `}M${5},${Math.max(y0 + 6, -g + 30)} L${4},${stickBelow - 40}`}
        stroke={C.woodShade}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
  if (part === "stick") return <g data-id={id}>{stick}</g>;
  const board = (
    <g>
      {/* a thin drop of shade under the board's right and bottom edges, as in the hero art */}
      <rect x={(-w / 2) * k + 8} y={top + 8} width={w * k} height={h} rx={5} fill={C.ink} opacity={0.18} />
      <rect
        x={(-w / 2) * k}
        y={top}
        width={w * k}
        height={h}
        rx={5}
        fill={front ? C.card : C.cardBack}
        stroke={C.ink}
        strokeWidth={OUT}
      />
      <g transform={`scale(${k} 1)`}>
      {front ? (
        <g>
          <rect x={-w / 2 + 6} y={top + h - 20} width={w - 12} height={14} rx={4} fill={C.cardShade} opacity={0.7} />
          <text
            x={0}
            y={top + 22}
            textAnchor="middle"
            fontFamily="Fredoka"
            fontWeight={700}
            fontSize={72}
            fill={C.ink}
            letterSpacing={1}
          >
            <tspan x={0} dy={66}>
              DOWN
            </tspan>
            <tspan x={0} dy={72}>
              WITH
            </tspan>
            <tspan x={0} dy={72}>
              HUNGER
            </tspan>
          </text>
        </g>
      ) : (
        <g stroke={C.cardBackShade} strokeWidth={3} fill="none" strokeLinecap="round">
          {/* corrugation and a torn corner: plain cardboard */}
          {[0.22, 0.42, 0.62, 0.8].map((f) => (
            <path key={f} d={`M${-w / 2 + 18},${top + h * f} L${w / 2 - 18},${top + h * f + 3}`} opacity={0.6} />
          ))}
          <path d={`M${w / 2 - 46},${top + 4} L${w / 2 - 4},${top + 40}`} stroke={C.ink} strokeWidth={4} opacity={0.5} />
        </g>
      )}
      </g>
    </g>
  );
  // front view: the stick runs behind the board; from the back it is in front
  return <g data-id={id}>{front ? [<g key="s">{stick}</g>, <g key="b">{board}</g>] : [<g key="b">{board}</g>, <g key="s">{stick}</g>]}</g>;
}

/* ── the wrap (the hero's sandwich) ─────────────────────────────────────────
 * Local frame: origin where the hand holds it, standing up the -y axis.
 */
export function Wrap() {
  const body = smoothClosed(
    [
      [-58, -168],
      [-50, -60],
      [-44, 40],
      [-34, 92],
      [0, 106],
      [34, 92],
      [44, 40],
      [52, -60],
      [62, -168],
      [0, -150],
    ],
    1,
  );
  const top = smoothClosed(
    [
      [-62, -170],
      [-30, -192],
      [6, -196],
      [44, -190],
      [64, -170],
      [30, -150],
      [-6, -146],
      [-40, -152],
    ],
    1,
  );
  // filling peeking over the rim: lettuce, meat and tomato blobs
  const lettuce: [number, number, number][] = [
    [-46, -188, 15],
    [-22, -204, 16],
    [8, -210, 15],
    [34, -202, 15],
    [54, -184, 13],
  ];
  const meat: [number, number, number][] = [
    [-30, -184, 12],
    [-4, -192, 13],
    [22, -188, 12],
    [42, -176, 10],
    [-14, -172, 10],
  ];
  const tomato: [number, number, number][] = [
    [-40, -172, 8],
    [10, -176, 8],
    [32, -168, 7],
  ];
  return (
    <g>
      {/* filling, outlined as one mass */}
      <g stroke={C.ink} strokeWidth={OUT * 2}>
        {lettuce.map(([x, y, r], i) => (
          <circle key={`lo${i}`} cx={x} cy={y} r={r} fill={C.ink} />
        ))}
      </g>
      {lettuce.map(([x, y, r], i) => (
        <circle key={`l${i}`} cx={x} cy={y} r={r} fill={C.lettuce} />
      ))}
      {meat.map(([x, y, r], i) => (
        <circle key={`m${i}`} cx={x} cy={y} r={r} fill={C.meat} stroke={C.ink} strokeWidth={3} />
      ))}
      {tomato.map(([x, y, r], i) => (
        <circle key={`t${i}`} cx={x} cy={y} r={r} fill={C.tomato} stroke={C.ink} strokeWidth={3} />
      ))}
      {/* the tortilla */}
      <path d={body} fill={C.tortilla} stroke={C.ink} strokeWidth={OUT} strokeLinejoin="round" />
      {/* shade down the right side */}
      <path
        d={smoothOpen([
          [40, -150],
          [44, -60],
          [38, 40],
          [26, 90],
        ])}
        fill="none"
        stroke={C.tortillaShade}
        strokeWidth={14}
        strokeLinecap="round"
        opacity={0.8}
      />
      {/* the folded flap: its edge spirals down the front */}
      <path
        d={smoothOpen([
          [58, -128],
          [20, -96],
          [-8, -44],
          [-14, 18],
          [-30, 80],
        ])}
        fill="none"
        stroke={C.ink}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={smoothOpen([
          [-52, -36],
          [-30, -10],
          [-16, 12],
        ])}
        fill="none"
        stroke={C.ink}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* the rim of the opening */}
      <path d={top} fill="none" stroke={C.ink} strokeWidth={5} opacity={0.9} />
      {/* grill marks */}
      {[
        [-30, -120],
        [10, -128],
        [-22, -70],
        [28, -40],
        [-34, 10],
        [16, 30],
        [-6, 68],
        [30, -96],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={4} ry={3} fill={C.grill} />
      ))}
    </g>
  );
}

/* ── the idea bulb ─────────────────────────────────────────────────────── */
export function Bulb({ glow }: { glow: number }) {
  return (
    <g>
      {glow > 0.01 ? (
        <g stroke={C.bulbRay} strokeWidth={9} strokeLinecap="round" opacity={glow}>
          {[-90, -45, 0, 45, 90, 135, 180, 225].map((a) => {
            const r = (a * Math.PI) / 180;
            const r0 = 70;
            const r1 = 70 + 34 * glow;
            return <line key={a} x1={Math.cos(r) * r0} y1={-8 + Math.sin(r) * r0} x2={Math.cos(r) * r1} y2={-8 + Math.sin(r) * r1} />;
          })}
        </g>
      ) : null}
      <rect x={-20} y={38} width={40} height={30} rx={6} fill={C.bulbBase} stroke={C.ink} strokeWidth={OUT} />
      <path d="M-20,48 L20,48 M-20,58 L20,58" stroke={C.ink} strokeWidth={4} />
      <path
        d={smoothClosed(
          [
            [0, -54],
            [38, -36],
            [44, 0],
            [24, 28],
            [18, 40],
            [-18, 40],
            [-24, 28],
            [-44, 0],
            [-38, -36],
          ],
          1,
        )}
        fill={glow > 0.5 ? C.bulbOn : C.bulbOff}
        stroke={C.ink}
        strokeWidth={OUT}
      />
      <path d="M-10,36 L-6,6 L0,16 L6,6 L10,36" fill="none" stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
      <ellipse cx={-16} cy={-22} rx={8} ry={13} fill={C.white} opacity={0.8} transform="rotate(25 -16 -22)" />
    </g>
  );
}

export type { Vec };
