import React from "react";

import type { Vec } from "./motion";
import { C } from "./palette";

/**
 * A comic speech balloon in screen space. Words fade up at the moment they are
 * spoken; their places are fixed from the first frame, so the text never reflows.
 */
export type BubbleProps = {
  /** box (top-left, size) in screen px */
  x: number;
  y: number;
  w: number;
  h: number;
  /** where the tail points (the mouth), screen px */
  tail: Vec;
  /** 0..1 pop-in scale progress and fade */
  scale: number;
  opacity: number;
  /** words with the time (s, relative to `t`) each appears */
  words: { text: string; at: number }[];
  t: number;
  fontSize: number;
  spiky?: boolean;
  /** force line breaks: indexes of words that start a new line */
  breaks?: number[];
};

const OUT = 7;

function ellipsePts(cx: number, cy: number, rx: number, ry: number, n: number, spiky: boolean): Vec[] {
  const pts: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = spiky ? (i % 2 === 0 ? 1.12 : 0.9) : 1;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}

export function Bubble(p: BubbleProps) {
  if (p.opacity <= 0.001 || p.scale <= 0.001) return null;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const rx = p.w / 2;
  const ry = p.h / 2;
  // tail: a curved wedge from the balloon's edge towards the mouth, stopping short of it
  // aim beside the mouth, towards the balloon, so the tail never crosses the face
  const aim: Vec = [p.tail[0] + 70, p.tail[1] - 6];
  const dx = aim[0] - cx;
  const dy = aim[1] - cy;
  const ang = Math.atan2(dy / ry, dx / rx);
  const spread = 0.2;
  const e1: Vec = [cx + Math.cos(ang - spread) * rx * 0.92, cy + Math.sin(ang - spread) * ry * 0.92];
  const e2: Vec = [cx + Math.cos(ang + spread) * rx * 0.92, cy + Math.sin(ang + spread) * ry * 0.92];
  const edge: Vec = [cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry];
  const dist = Math.hypot(aim[0] - edge[0], aim[1] - edge[1]);
  const reach = Math.min(dist - 20, 96);
  const dir: Vec = [(aim[0] - edge[0]) / (dist || 1), (aim[1] - edge[1]) / (dist || 1)];
  const tip: Vec = [edge[0] + dir[0] * Math.max(30, reach), edge[1] + dir[1] * Math.max(30, reach)];
  const bow: Vec = [-dir[1] * 14, dir[0] * 14];
  const tailD = `M${e1[0]},${e1[1]} Q${(e1[0] + tip[0]) / 2 + bow[0]},${(e1[1] + tip[1]) / 2 + bow[1]} ${tip[0]},${tip[1]} Q${
    (e2[0] + tip[0]) / 2 + bow[0] * 0.4
  },${(e2[1] + tip[1]) / 2 + bow[1] * 0.4} ${e2[0]},${e2[1]} Z`;

  let body: string;
  if (p.spiky) {
    const pts = ellipsePts(cx, cy, rx * 0.9, ry * 0.9, 26, true);
    body = `M${pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" L")} Z`;
  } else {
    body = `M${cx - rx},${cy} A${rx},${ry} 0 1,0 ${cx + rx},${cy} A${rx},${ry} 0 1,0 ${cx - rx},${cy} Z`;
  }

  // lines of words
  const lines: { text: string; at: number }[][] = [];
  p.words.forEach((w, i) => {
    if (i === 0 || p.breaks?.includes(i)) lines.push([]);
    lines[lines.length - 1].push(w);
  });

  const origin = `${tip[0]}px ${tip[1]}px`;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `scale(${p.scale})`,
        transformOrigin: origin,
        opacity: p.opacity,
      }}
    >
      <svg width={1080} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g stroke={C.ink} strokeWidth={OUT * 2} strokeLinejoin="round" fill={C.ink}>
          <path d={tailD} />
          <path d={body} />
        </g>
        <path d={tailD} fill={C.bubble} />
        <path d={body} fill={C.bubble} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: p.x,
          top: p.y,
          width: p.w,
          height: p.h,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Fredoka",
          fontWeight: 700,
          fontSize: p.fontSize,
          lineHeight: 1.04,
          color: C.ink,
          textAlign: "center",
          letterSpacing: 0.5,
        }}
      >
        {lines.map((ln, i) => (
          <div key={i} style={{ whiteSpace: "nowrap" }}>
            {ln.map((w, j) => {
              const k = Math.max(0, Math.min(1, (p.t - w.at) / 0.07));
              return (
                <span
                  key={j}
                  style={{
                    display: "inline-block",
                    opacity: k,
                    transform: `translateY(${(1 - k) * 8}px) scale(${0.85 + 0.15 * k})`,
                    marginRight: j < ln.length - 1 ? "0.26em" : 0,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
