'use client';

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Rises and fades its content in, once, as it scrolls into view. With
 * `stagger`, each child arrives that many seconds after the one before it.
 *
 * React Bits' AnimatedContent, cut down to the one entrance the home page uses.
 * One other change: the original renders its wrapper `invisible` until GSAP
 * takes over, so without JavaScript the content never appears. Here the markup
 * is visible as served; the paused fromTo sets the start pose in a layout
 * effect before the first client paint. Use it below the fold, where that
 * hand-over is never on screen.
 */
export default function AnimatedContent({
  children,
  distance,
  duration,
  stagger = 0,
  className
}: {
  children: ReactNode;
  distance: number;
  duration: number;
  stagger?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const targets = stagger > 0 && el.children.length ? Array.from(el.children) : [el];
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          gsap.set(targets, { clearProps: 'transform' });
        }
      });
      tl.fromTo(
        targets,
        { y: distance, opacity: 0 },
        { y: 0, opacity: 1, duration, ease: 'power3.out', stagger }
      );

      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => tl.play() });
    }, el);

    return () => ctx.revert();
  }, [distance, duration, stagger]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
