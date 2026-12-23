'use client';

import { useEffect, useRef } from 'react';

/**
 * The house version of a cartoon impact: short, thick strokes in the palette's
 * gold, brick and teal, so a burst reads on the cream ground and on the sky.
 */
const COLORS = ['#f5a623', '#a8382b', '#1f7a84'];
const SIZE = 12;
const RADIUS = 26;
const COUNT = 9;
const WIDTH = 3;
const DURATION = 420;
const RANDOMNESS = 0.35;

/** How far a burst can reach from the click, stroke ends included. */
const REACH = RADIUS * (1 + 0.35 * RANDOMNESS) + SIZE * (1 + 0.4 * RANDOMNESS) + WIDTH * 2 + 6;

const MAX_BURSTS = 32;
const REDUCED_MS = 320;

interface Spark {
  angle: number;
  reach: number;
  scale: number;
  life: number;
  color: string;
}

interface Burst {
  x: number;
  y: number;
  start: number;
  sparks: Spark[];
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  ratio: number;
  left: number;
  top: number;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const jitter = (amount: number) => (Math.random() - 0.5) * amount * RANDOMNESS;

/**
 * Click sparks — React Bits' ClickSpark, cut down to the line burst the site
 * uses and adapted to run once for the whole site from the root layout.
 *
 * The original wraps its children in a positioned div and listens on it. Here
 * that would put a wrapper between <body>'s flex column and every page's
 * footer, so instead it listens on the document and draws into one fixed,
 * click-through layer over the viewport. Reduced motion gets a brief static
 * flash.
 */
export function ClickSpark() {
  const layerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bursts: Burst[] = [];
    let raf = 0;
    let lastPress = { time: -1e9, x: 0, y: 0 };

    /** Draws one spark; false once its life is over. */
    const drawSpark = (burst: Burst, spark: Spark, elapsed: number) => {
      const p = elapsed / (reduced ? REDUCED_MS : DURATION * spark.life);
      if (p >= 1) return false;
      const fade = reduced ? 1 - p : 1 - smoothstep(0.55, 1, p);
      if (fade <= 0) return true;

      const from = RADIUS * spark.reach * (reduced ? 0.55 : easeOut(Math.max(p, 0)));
      const length = SIZE * spark.scale * (reduced ? 0.5 : Math.pow(1 - Math.max(p, 0), 1.6));
      const to = from + Math.max(0.01, length);
      const cos = Math.cos(spark.angle);
      const sin = Math.sin(spark.angle);

      const { ctx } = burst;
      ctx.strokeStyle = spark.color;
      ctx.lineCap = 'round';
      ctx.globalAlpha = fade;
      ctx.lineWidth = WIDTH * spark.scale;
      ctx.beginPath();
      ctx.moveTo(burst.x + cos * from, burst.y + sin * from);
      ctx.lineTo(burst.x + cos * to, burst.y + sin * to);
      ctx.stroke();
      return true;
    };

    const remove = (burst: Burst) => {
      burst.canvas.remove();
      const index = bursts.indexOf(burst);
      if (index >= 0) bursts.splice(index, 1);
    };

    const frame = (now: number) => {
      raf = 0;
      for (const burst of [...bursts]) {
        const { ctx, ratio } = burst;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, burst.canvas.width, burst.canvas.height);
        ctx.setTransform(ratio, 0, 0, ratio, -burst.left * ratio, -burst.top * ratio);
        let alive = false;
        for (const spark of burst.sparks) {
          if (drawSpark(burst, spark, now - burst.start)) alive = true;
        }
        if (!alive) remove(burst);
      }
      if (bursts.length) raf = requestAnimationFrame(frame);
    };

    const spawn = (x: number, y: number) => {
      const left = Math.max(x - REACH, 0);
      const top = Math.max(y - REACH, 0);
      const width = Math.min(x + REACH, window.innerWidth) - left;
      const height = Math.min(y + REACH, window.innerHeight) - top;
      if (width < 1 || height < 1) return;

      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
      Object.assign(canvas.style, {
        position: 'absolute',
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        display: 'block'
      });
      layer.appendChild(canvas);

      const step = (Math.PI * 2) / COUNT;
      const offset = Math.floor(Math.random() * COLORS.length);
      const sparks = Array.from({ length: COUNT }, (_, i) => ({
        angle: step * i - Math.PI / 2 + jitter(0.9) * step,
        reach: 1 + jitter(0.7),
        scale: 1 + jitter(0.8),
        life: 1 + jitter(0.5),
        color: COLORS[(i + offset) % COLORS.length]
      }));

      bursts.push({ x, y, start: performance.now(), sparks, canvas, ctx, ratio, left, top });
      while (bursts.length > MAX_BURSTS) remove(bursts[0]);
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      lastPress = { time: performance.now(), x: event.clientX, y: event.clientY };
      spawn(event.clientX, event.clientY);
    };

    // Taps and keyboard presses. A mouse click already sparked on the way down.
    const onClick = (event: MouseEvent) => {
      if ('pointerType' in event && event.pointerType === 'mouse') return;
      if (event.detail === 0) {
        const target = event.target instanceof Element ? event.target : layer;
        const rect = target.getBoundingClientRect();
        spawn(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return;
      }
      const recent =
        performance.now() - lastPress.time < 700 &&
        Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y) < 12;
      if (!recent) spawn(event.clientX, event.clientY);
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('click', onClick);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('click', onClick);
      for (const burst of [...bursts]) remove(burst);
    };
  }, []);

  return (
    <span
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
    />
  );
}
