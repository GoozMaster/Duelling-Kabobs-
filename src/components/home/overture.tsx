"use client";

import { useEffect, useRef, useState } from "react";

import s from "./home.module.css";

/**
 * ACT 0 — the intro film.
 *
 * A 15.7 s cartoon (video/src/intro, exported to /video/intro.mp4) that covers
 * the screen on every fresh load of the site and then fades to the homepage.
 *
 * - It is server-rendered, so the homepage never flashes before it.
 * - Sound is on. Browsers refuse to start sound without a tap from a visitor
 *   they don't know yet, so when play() is refused the first frame waits with a
 *   Play button and the film starts, with sound, on the tap.
 * - It fills the screen at any shape: the web copy pads the square film with its
 *   own flat background, and `cover` crops only that padding (home.module.css).
 * - Reduced-motion visitors never see it: a CSS media query hides it before any
 *   JavaScript runs; the effects below then neither play it nor lock the page.
 * - Client-side navigation back to the homepage doesn't replay it; only a full
 *   load does.
 */

/** Set once the intro has run in this page load, so going Home again skips it. */
let playedThisLoad = false;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How long the overlay takes to fade once the film ends or is skipped. */
const FADE_MS = 700;

export function Overture() {
  const [dismissed, setDismissed] = useState(() => playedThisLoad);
  const [leaving, setLeaving] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const scrollY = useRef(0);

  const leave = () => {
    setLeaving(true);
    video.current?.pause();
  };

  // Start the film with sound. If the browser refuses, wait for a tap.
  useEffect(() => {
    if (dismissed) return;
    playedThisLoad = true;

    const v = video.current;
    if (!v) return;
    if (prefersReducedMotion()) {
      // Already hidden by CSS; stop it downloading too.
      v.removeAttribute("src");
      v.load();
      return;
    }
    v.muted = false;
    v.play().catch(() => setNeedsTap(true));
  }, [dismissed]);

  // Remove the overlay once its fade has finished.
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setDismissed(true), FADE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  /**
   * Lock the page while the film is up. `position: fixed` on the body rather
   * than `overflow: hidden`, because iOS Safari ignores the latter; the scroll
   * position is captured and restored by hand since fixing the body resets it.
   */
  useEffect(() => {
    if (dismissed || leaving || prefersReducedMotion()) return;

    scrollY.current = window.scrollY;
    const { body } = document;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY.current}px`;
    body.style.width = "100%";

    return () => {
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      window.scrollTo(0, scrollY.current);
    };
  }, [dismissed, leaving]);

  // Escape is what people reach for to dismiss something covering the page.
  useEffect(() => {
    if (dismissed || leaving) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismissed, leaving]);

  if (dismissed) return null;

  const playWithSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = false;
    v.play().then(
      () => setNeedsTap(false),
      // Still refused (rare): play it silent rather than not at all.
      () => {
        v.muted = true;
        v.play().catch(() => leave());
        setNeedsTap(false);
      },
    );
  };

  return (
    <div
      className={`${s.intro} ${leaving ? s.introOut : ""}`}
      role="dialog"
      aria-label="Down With Hunger intro"
      aria-hidden={leaving}
    >
      <video
        ref={video}
        className={s.introVideo}
        src="/video/intro.mp4"
        poster="/video/intro-poster.jpg"
        preload="auto"
        playsInline
        onEnded={leave}
        onError={leave}
        aria-label="A cartoon man can't decide what to make for dinner, so he protests: Down with Hunger!"
      />

      {needsTap && (
        <button type="button" className={s.introPlay} onClick={playWithSound}>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="28" height="28">
            <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
          </svg>
          Play intro
        </button>
      )}

      <button type="button" className={s.introSkip} onClick={leave}>
        Skip
      </button>
    </div>
  );
}
