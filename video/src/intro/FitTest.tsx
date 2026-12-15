import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

import { Arm, type ArmProps, Hand, type HandShape } from "./arm";
import { Bubble } from "./bubble";
import { Bulb, Sign, Wrap } from "./props";
import { Brows, type BrowState, EyeFar, EyeNear, type EyeState, Mouth, V } from "./face";
import { C } from "./palette";

export const AKIMBO_R: Omit<ArmProps, "id"> = {
  shoulder: [438, 440],
  target: [318, 668],
  pole: [261, 347],
  l1: 205,
  l2: 140,
  hand: "fist",
  rot: 0.3,
  sx: 1,
  scale: 1.25,
  curl: 0,
  widths: [108, 104, 100],
};
export const AKIMBO_L: Omit<ArmProps, "id"> = {
  shoulder: [765, 448],
  target: [818, 662],
  pole: [959, 400],
  l1: 135,
  l2: 140,
  hand: "fist",
  rot: -26,
  sx: -1,
  scale: 1.25,
  curl: 0,
  widths: [104, 100, 98],
  shadeSide: -1,
};

/** Proof sheet: the rig's akimbo pose under the original picture at 45%. */
export function FitTest() {
  const x0 = 150;
  const y0 = 120;
  const span = 860;
  const k = 1080 / span;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <svg width={1080} height={1080} viewBox={`${x0} ${y0} ${span} ${span}`}>
        <image href={staticFile("intro/body.png")} x={0} y={0} width={1122} height={1402} />
        <image href={staticFile("intro/head.png")} x={0} y={0} width={1122} height={1402} />
        <image href={staticFile("intro/nose.png")} x={0} y={0} width={1122} height={1402} />
        <Arm id="R" {...AKIMBO_R} />
        <Arm id="L" {...AKIMBO_L} />
        <image href={staticFile("intro/ref.png")} x={0} y={0} width={1122} height={1402} opacity={0} />
      </svg>
      <div style={{ position: "absolute", left: 8, top: 8, font: "20px monospace", color: "#000" }}>k={k.toFixed(3)}</div>
    </AbsoluteFill>
  );
}

const SHAPES: HandShape[] = ["fist", "grip", "hold", "open", "point", "scratch", "flat", "relaxed"];

/** Every hand shape, large, for checking the drawing. */
export function HandSheet() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <svg width={1080} height={1080} viewBox="0 0 1080 1080">
        {SHAPES.map((s, i) => (
          <g key={s} transform={`translate(${110 + (i % 4) * 260} ${200 + Math.floor(i / 4) * 460}) scale(2)`}>
            <Hand shape={s} id={`h${i}`} curl={0.5} held={s === "grip" || s === "hold" ? <rect x={s === "grip" ? 30 : 34} y={-70} width={s === "grip" ? 16 : 40} height={140} fill="#b0763e" stroke="#130803" strokeWidth={6} /> : undefined} />
            <text x={10} y={90} fontSize={14} fontFamily="monospace">{s}</text>
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
}

const FACES: { name: string; eyes: Partial<EyeState>; brows: Partial<BrowState>; mouth: keyof typeof V }[] = [
  { name: "rest", eyes: {}, brows: {}, mouth: "rest" },
  { name: "A", eyes: {}, brows: { raise: 4 }, mouth: "A" },
  { name: "O", eyes: { scale: 1.25 }, brows: { raise: 12, arch: 4 }, mouth: "O" },
  { name: "I", eyes: { squint: 0.5 }, brows: {}, mouth: "I" },
  { name: "F", eyes: { look: [4, -6] }, brows: { inner: 8 }, mouth: "F" },
  { name: "grit", eyes: { squint: 0.6 }, brows: { raise: -6, inner: -12 }, mouth: "grit" },
  { name: "laugh", eyes: { happy: 1 }, brows: { raise: 10, arch: 6 }, mouth: "laugh" },
  { name: "grin", eyes: { squint: 0.7 }, brows: { raise: 5 }, mouth: "grin" },
  { name: "hmm", eyes: { look: [-5, -8], open: 0.85 }, brows: { inner: 10 }, mouth: "hmm" },
];

/** Face states on the real head, for checking the drawing. */
export function FaceSheet() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      {FACES.map((f, i) => {
        const eyes: EyeState = { open: 1, happy: 0, scale: 1, look: [0, 0], squint: 0, ...f.eyes };
        const brows: BrowState = { raise: 0, inner: 0, arch: 0, ...f.brows };
        return (
          <svg
            key={f.name}
            width={360}
            height={360}
            viewBox="450 90 330 330"
            style={{ position: "absolute", left: (i % 3) * 360, top: Math.floor(i / 3) * 360 }}
          >
            <image href={staticFile("intro/head.png")} x={0} y={0} width={1122} height={1402} />
            <EyeFar s={eyes} />
            <image href={staticFile("intro/nose.png")} x={0} y={0} width={1122} height={1402} />
            <EyeNear s={eyes} />
            <Brows s={brows} />
            <Mouth s={V[f.mouth]} id={`m${i}`} />
            <text x={460} y={112} fontSize={16} fontFamily="monospace">{f.name}</text>
          </svg>
        );
      })}
    </AbsoluteFill>
  );
}

/** The props: sign front / mid-turn / back, the wrap, the bulb off and on, and two balloons. */
export function PropsSheet() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <svg width={1080} height={1080} viewBox="0 0 1080 1080">
        <g transform="translate(150 470) scale(0.62)">
          <Sign face={1} id="s1" below={330} />
        </g>
        <g transform="translate(400 470) scale(0.62)">
          <Sign face={0.35} id="s2" below={330} />
        </g>
        <g transform="translate(620 470) scale(0.62)">
          <Sign face={-1} id="s3" below={330} />
        </g>
        <g transform="translate(900 300) scale(0.9)">
          <Wrap />
        </g>
        <g transform="translate(160 800) scale(1)">
          <Bulb glow={0} />
        </g>
        <g transform="translate(360 800) scale(1)">
          <Bulb glow={1} />
        </g>
      </svg>
      <Bubble x={520} y={640} w={500} h={200} tail={[560, 1000]} scale={1} opacity={1} t={9} fontSize={46}
        words={[{ text: "I", at: 0 }, { text: "wonder", at: 0 }, { text: "what", at: 0 }, { text: "to", at: 0 }, { text: "make", at: 0 }, { text: "for", at: 0 }, { text: "dinner...", at: 0 }]}
        breaks={[3]} />
      <Bubble x={560} y={880} w={420} h={170} tail={[500, 1060]} scale={1} opacity={1} t={9} fontSize={50} spiky
        words={[{ text: "DAMN", at: 0 }, { text: "IT!", at: 0 }]} />
    </AbsoluteFill>
  );
}
