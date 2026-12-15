/**
 * Mouth shapes for each voice line, read off the takes' spectrograms (formant
 * tracks, bursts, nasal murmurs and frication) against the known words. Times are
 * seconds into the trimmed line (video/public/intro/vo/<line>.wav).
 */
import { mixMouth, type MouthState, V } from "./face";

type K = [number, keyof typeof V];

export const LINES = {
  // "I wonder what to make for dinner..."
  a: {
    dur: 1.636,
    words: [
      ["I", 0.02],
      ["wonder", 0.16],
      ["what", 0.5],
      ["to", 0.58],
      ["make", 0.66],
      ["for", 0.95],
      ["dinner...", 1.13],
    ],
    keys: [
      [0.0, "rest"],
      [0.055, "A"],
      [0.115, "I"],
      [0.175, "U"],
      [0.255, "A"],
      [0.355, "L"],
      [0.425, "L"],
      [0.465, "R"],
      [0.515, "U"],
      [0.545, "A"],
      [0.578, "L"],
      [0.615, "U"],
      [0.665, "M"],
      [0.735, "E"],
      [0.835, "I"],
      [0.905, "K"],
      [0.985, "F"],
      [1.075, "R"],
      [1.155, "L"],
      [1.225, "I"],
      [1.295, "L"],
      [1.375, "R"],
      [1.5, "R"],
      [1.6, "rest"],
    ] as K[],
  },
  // "Damn it! I can't figure out what to make."
  b: {
    dur: 2.002,
    words: [
      ["Damn", 0.06],
      ["it!", 0.27],
      ["I", 0.54],
      ["can't", 0.66],
      ["figure", 0.87],
      ["out", 1.22],
      ["what", 1.41],
      ["to", 1.56],
      ["make.", 1.64],
    ],
    keys: [
      [0.0, "rest"],
      [0.07, "L"],
      [0.12, "A"],
      [0.2, "E"],
      [0.245, "M"],
      [0.29, "I"],
      [0.34, "L"],
      [0.4, "rest"],
      [0.51, "rest"],
      [0.56, "A"],
      [0.62, "I"],
      [0.67, "K"],
      [0.74, "E"],
      [0.83, "L"],
      [0.89, "F"],
      [0.96, "I"],
      [1.02, "K"],
      [1.08, "R"],
      [1.16, "R"],
      [1.25, "R"],
      [1.3, "A"],
      [1.36, "U"],
      [1.4, "L"],
      [1.45, "U"],
      [1.5, "A"],
      [1.56, "L"],
      [1.6, "U"],
      [1.65, "M"],
      [1.72, "E"],
      [1.79, "I"],
      [1.85, "K"],
      [1.95, "rest"],
    ] as K[],
  },
  // "Wait..."
  c: {
    dur: 0.58,
    words: [["Wait...", 0.01]],
    keys: [
      [0.0, "U"],
      [0.03, "U"],
      [0.09, "E"],
      [0.165, "I"],
      [0.225, "L"],
      [0.27, "L"],
      [0.36, "rest"],
    ] as K[],
  },
  // "That's it! I know what to do!"
  d: {
    dur: 1.742,
    words: [
      ["That's", 0.02],
      ["it!", 0.25],
      ["I", 0.59],
      ["know", 0.72],
      ["what", 0.85],
      ["to", 1.0],
      ["do!", 1.12],
    ],
    keys: [
      [0.0, "rest"],
      [0.03, "L"],
      [0.09, "E"],
      [0.17, "S"],
      [0.23, "S"],
      [0.28, "I"],
      [0.35, "L"],
      [0.42, "rest"],
      [0.57, "rest"],
      [0.62, "A"],
      [0.69, "I"],
      [0.74, "L"],
      [0.79, "O"],
      [0.84, "U"],
      [0.88, "A"],
      [0.95, "L"],
      [1.04, "L"],
      [1.08, "U"],
      [1.14, "L"],
      [1.2, "U"],
      [1.32, "U"],
      [1.45, "rest"],
    ] as K[],
  },
  // "I'm protesting!"
  e: {
    dur: 1.235,
    words: [
      ["I'm", 0.02],
      ["protesting!", 0.33],
    ],
    keys: [
      [0.0, "rest"],
      [0.045, "A"],
      [0.135, "I"],
      [0.225, "M"],
      [0.315, "M"],
      [0.355, "R"],
      [0.415, "O"],
      [0.465, "U"],
      [0.505, "L"],
      [0.585, "E"],
      [0.675, "S"],
      [0.745, "L"],
      [0.805, "I"],
      [0.875, "K"],
      [1.0, "K"],
      [1.1, "rest"],
    ] as K[],
  },
  // "Down with Hunger!"
  f1: {
    dur: 1.067,
    words: [
      ["DOWN", 0.02],
      ["WITH", 0.33],
      ["HUNGER!", 0.45],
    ],
    keys: [
      [0.0, "rest"],
      [0.03, "L"],
      [0.09, "A"],
      [0.23, "O"],
      [0.29, "U"],
      [0.32, "L"],
      [0.36, "U"],
      [0.39, "I"],
      [0.42, "L"],
      [0.46, "K"],
      [0.51, "A"],
      [0.59, "L"],
      [0.62, "K"],
      [0.68, "R"],
      [0.83, "R"],
      [0.95, "rest"],
    ] as K[],
  },
  f2: {
    dur: 1.154,
    words: [
      ["DOWN", 0.02],
      ["WITH", 0.26],
      ["HUNGER!", 0.4],
    ],
    keys: [
      [0.0, "rest"],
      [0.03, "L"],
      [0.08, "A"],
      [0.2, "O"],
      [0.24, "U"],
      [0.265, "L"],
      [0.29, "U"],
      [0.31, "I"],
      [0.35, "L"],
      [0.42, "K"],
      [0.52, "A"],
      [0.64, "L"],
      [0.69, "K"],
      [0.75, "R"],
      [0.92, "R"],
      [1.04, "rest"],
    ] as K[],
  },
} as const;

export type LineId = keyof typeof LINES;

const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * The mouth at time t into a line. Each key is a target reached at its time; the
 * move into it takes at most `blend` seconds, so held sounds hold and quick ones
 * still land (coarticulation without mush).
 */
export function lipAt(id: LineId, t: number, blend = 0.075): MouthState {
  const keys = LINES[id].keys as K[];
  if (t <= keys[0][0]) return V[keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const start = Math.max(t0, t1 - blend);
      const k = t <= start ? 0 : (t - start) / Math.max(1e-6, t1 - start);
      return mixMouth(V[v0], V[v1], smooth(Math.min(1, k)));
    }
  }
  return V[keys[keys.length - 1][1]];
}
