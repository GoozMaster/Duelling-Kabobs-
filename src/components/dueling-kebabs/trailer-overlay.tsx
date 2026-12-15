"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import s from "./trailer-overlay.module.css"

const SRC = "/dueling-kebabs/shawarma-vs-koobideh-trailer.mp4"

type Fallback = "none" | "tap" | "unmute"

function exitFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

/**
 * The Dueling Kebabs trailer: plays on every visit to the page, full screen
 * where the browser allows it, over the page itself.
 *
 * Deliberately no "seen" flag in any storage. The overlay is open in the first
 * render, so it is part of the server HTML and covers the page before
 * hydration; leaving the page unmounts it and coming back mounts a fresh one,
 * which replays.
 *
 * Browsers gate two things without a user gesture, and both are handled by
 * trying and falling back rather than by guessing:
 *  - requestFullscreen() usually rejects → the fixed full-viewport overlay is
 *    the fallback, and nothing is shown to the visitor about it.
 *  - play() with sound may reject → retry muted, with an Unmute button; if even
 *    that is refused, a Tap to play button.
 */
export function TrailerOverlay() {
  const [open, setOpen] = useState(true)
  const [fallback, setFallback] = useState<Fallback>("none")
  const rootRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const enteredFullscreen = useRef(false)

  const close = useCallback(() => {
    videoRef.current?.pause()
    exitFullscreen()
    setOpen(false)
  }, [])

  // Start playback and fullscreen on mount; undo both on unmount.
  useEffect(() => {
    const root = rootRef.current
    const video = videoRef.current
    if (!root || !video) return

    root.requestFullscreen?.().then(
      () => {
        enteredFullscreen.current = true
      },
      () => {
        // Needs a gesture. The fixed overlay already covers the viewport.
      },
    )

    video.muted = false
    video.play().catch(() => {
      video.muted = true
      video.play().then(
        () => setFallback("unmute"),
        () => setFallback("tap"),
      )
    })

    // Escape in fullscreen is handled by the browser and fires no keydown, so
    // leaving fullscreen after we entered it counts as dismissing the trailer.
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredFullscreen.current) {
        enteredFullscreen.current = false
        setOpen(false)
        video.pause()
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange)

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange)
      enteredFullscreen.current = false
      video.pause()
      exitFullscreen()
    }
  }, [])

  // Lock page scroll underneath while the overlay is up.
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, close])

  if (!open) return null

  const startFromGesture = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = false
    video.play().then(
      () => setFallback("none"),
      () => {},
    )
    rootRef.current?.requestFullscreen?.().then(
      () => {
        enteredFullscreen.current = true
      },
      () => {},
    )
  }

  const unmute = () => {
    const video = videoRef.current
    if (video) video.muted = false
    setFallback("none")
  }

  return (
    <div
      ref={rootRef}
      className={s.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="Dueling Kebabs trailer"
    >
      <noscript>
        <style>{`.${s.overlay}{display:none}`}</style>
      </noscript>
      <video
        ref={videoRef}
        className={s.video}
        src={SRC}
        playsInline
        preload="auto"
        onEnded={close}
        aria-label="Shawarma versus koobideh: the Dueling Kebabs trailer"
      />

      {fallback === "tap" && (
        <button type="button" className={s.center} onClick={startFromGesture}>
          Tap to play
        </button>
      )}
      {fallback === "unmute" && (
        <button type="button" className={s.unmute} onClick={unmute}>
          Unmute
        </button>
      )}

      <button type="button" className={s.skip} onClick={close} autoFocus>
        Skip
      </button>
    </div>
  )
}
