import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Arm, type ArmProps, handFrame } from "./arm";
import { Bubble } from "./bubble";
import { Brows, EyeFar, EyeNear, Mouth } from "./face";
import { smoothOpen } from "./geom";
import { LINES } from "./lipsync";
import { ease, track, type Vec } from "./motion";
import { C, STROKE } from "./palette";
import { Bulb, Sign, Wrap } from "./props";
import { BALLOONS, CUE, FPS, poseAt, SIGN_AT, SIGN_BELOW, SIGN_SCALE, WRAP_AT, WRAP_SCALE } from "./script";
import { SvgImage } from "./svgimage";
import { apply, chain, svg } from "./xf";

const Layer = ({ name }: { name: string }) => <SvgImage name={name} />;

/** The front edge of the coat's viewer-left panel (body space), where the left hand slips under. */
const LAPEL: Vec[] = [
  [496, 330],
  [507, 400],
  [512, 440],
  [517, 500],
  [524, 560],
  [529, 620],
  [533, 660],
  [537, 700],
  [541, 760],
];

export function Intro() {
  const frame = useCurrentFrame();
  const P = poseAt(frame / FPS);
  const t = P.t;

  const signWorld = {
    G: apply(P.B, P.sign.G),
    th: P.sign.th + P.lean,
  };
  const signT = (G: Vec, th: number, g: number) => `translate(${G[0]} ${G[1]}) rotate(${th}) translate(0 ${-g}) scale(${SIGN_SCALE})`;

  const armR: ArmProps = {
    id: "R",
    ...P.armR,
    widths: [108, 104, 100],
    heldProp: P.sign.held
      ? {
          node: (
            <g transform={`translate(0 ${-P.sign.g}) scale(${SIGN_SCALE})`}>
              <Sign face={P.sign.face} id="sf" below={SIGN_BELOW / SIGN_SCALE} part="stick" from={P.sign.g / SIGN_SCALE - 14} />
            </g>
          ),
          at: SIGN_AT,
          rot: P.sign.th,
        }
      : undefined,
  };
  const armL: ArmProps = {
    id: "L",
    ...P.armL,
    widths: [104, 100, 98],
    shadeSide: -1,
    heldProp: P.wrap.held
      ? {
          node: (
            <g transform={`scale(${WRAP_SCALE[0]} ${WRAP_SCALE[1]})`}>
              <Wrap />
            </g>
          ),
          at: WRAP_AT,
          rot: P.wrap.rho,
        }
      : undefined,
  };
  const handR = handFrame(P.armR).origin;
  const handL = handFrame(P.armL).origin;

  // the mouth on screen, for the balloon tails
  const toScreen = chain(P.cam, P.B, P.H);
  const mouthS = apply(toScreen, [602, 296]);

  const lapelClip = [
    `M${LAPEL[0][0] + 3 - 200},-3000`,
    ...LAPEL.map((p) => `L${p[0] + 3},${p[1]}`),
    `L${LAPEL[LAPEL.length - 1][0] + 3 + 200},4000 L6000,4000 L6000,-3000 Z`,
  ].join(" ");

  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <AbsoluteFill style={{ opacity: P.fade }}>
        <svg width={1080} height={1080} viewBox="0 0 1080 1080" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <clipPath id="lapel">
              <path d={lapelClip} />
            </clipPath>
            <clipPath id="overR">
              <circle cx={handR[0]} cy={handR[1]} r={125} />
            </clipPath>
            <clipPath id="overL">
              <circle cx={handL[0]} cy={handL[1]} r={125} />
            </clipPath>
          </defs>
          <g transform={svg(P.cam)}>
            {/* the sign, behind everything: resting on the ground, then carried */}
            <g transform={signT(signWorld.G, signWorld.th, P.sign.g)}>
              <Sign face={P.sign.face} id="sb" below={SIGN_BELOW / SIGN_SCALE} />
            </g>
            <g transform={svg(P.B)}>
              <Layer name="body" />
              <Arm {...armR} />
              <g clipPath={P.lapel ? "url(#lapel)" : undefined}>
                <Arm {...armL} />
              </g>
              {P.lapel ? (
                <path
                  d={smoothOpen(LAPEL.slice(2, 8))}
                  fill="none"
                  stroke={C.ink}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                />
              ) : null}
              <g transform={svg(P.H)}>
                <Layer name="head" />
                <EyeFar s={P.eyes} />
                <Layer name="nose" />
                <EyeNear s={P.eyes} />
                <Brows s={P.brows} />
                <Mouth s={P.mouth} id="m" />
              </g>
              {P.overR ? (
                <g clipPath="url(#overR)">
                  <Arm {...armR} id="Ro" />
                </g>
              ) : null}
              {P.overL ? (
                <g clipPath="url(#overL)">
                  <Arm {...armL} id="Lo" />
                </g>
              ) : null}
              {P.bulb.s > 0.001 ? (
                <g transform={`translate(${apply(P.H, P.bulb.at).join(" ")}) scale(${P.bulb.s})`}>
                  <Bulb glow={P.bulb.glow} />
                </g>
              ) : null}
            </g>
          </g>
        </svg>
        {BALLOONS.map((b) => {
          const pop = track(
            [
              { t: b.from, v: 0 },
              { t: b.from + 0.2, v: 1, e: b.line === "f1" ? ease.backSoft : ease.back },
              { t: b.to, v: 1 },
              { t: b.to + 0.14, v: 0, e: ease.in },
            ],
            t,
          );
          if (pop <= 0.001) return null;
          const opacity = Math.min(1, track([{ t: b.from, v: 0 }, { t: b.from + 0.07, v: 1, e: ease.linear }], t)) * (t > b.to ? pop : 1);
          const pulse =
            b.line === "f1"
              ? [CUE.f1 + 0.02, CUE.f1 + 0.47, CUE.f2 + 0.02, CUE.f2 + 0.47].reduce(
                  (acc, tk) => acc + 0.05 * Math.exp(-(((t - tk - 0.06) / 0.08) ** 2)),
                  0,
                )
              : 0;
          const words = (LINES[b.line].words as readonly (readonly [string, number])[]).map(([text, at]) => ({
            text,
            at: CUE[b.line] + at,
          }));
          return (
            <Bubble
              key={b.line}
              x={b.x}
              y={b.y}
              w={b.w}
              h={b.h}
              tail={mouthS}
              scale={(t > b.to ? 0.7 + 0.3 * pop : 0.3 + 0.7 * pop) + pulse}
              opacity={opacity}
              words={words}
              t={t}
              fontSize={b.font}
              spiky={b.spiky}
              breaks={b.breaks}
            />
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
