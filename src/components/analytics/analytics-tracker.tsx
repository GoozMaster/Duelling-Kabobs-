"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

import { track } from "@/lib/track"

/** Pages the owner uses; they are left out of the custom events. */
const SKIP = ["/admin", "/login"]

const STEPS = [25, 50, 75, 100]

/**
 * Renders nothing. Sends the events Google Analytics does not collect on its
 * own:
 *  - page_time    seconds a page was on screen (visible tab only)
 *  - scroll_depth how far down a page the visitor got, at 25/50/75/100%
 *  - outbound_link / email_click    clicks that leave the site
 *  - cuisine_select / surprise_spin / search_submit   the main actions
 */
export function AnalyticsTracker() {
  const pathname = usePathname()

  // One click and submit listener for the whole site, so the pages that
  // render server-side need no tracking code of their own.
  useEffect(() => {
    if (SKIP.some((p) => pathname.startsWith(p))) return

    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null
      const a = el?.closest?.("a[href]") as HTMLAnchorElement | null
      if (a) {
        const text = (a.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 80)
        if (a.protocol === "mailto:") {
          track("email_click", { link_text: text })
        } else if ((a.protocol === "http:" || a.protocol === "https:") && a.host !== location.host) {
          track("outbound_link", { link_url: a.href, link_domain: a.host, link_text: text })
        } else {
          const cuisine = new URL(a.href, location.href).searchParams.get("cuisine")
          if (cuisine && a.closest('nav[aria-label="Filter by cuisine"]')) {
            track("cuisine_select", { cuisine })
          }
        }
        return
      }
      const b = el?.closest?.("button") as HTMLButtonElement | null
      if (b && pathname === "/recipes/surprise" && b.getAttribute("aria-disabled") !== "true") {
        track("surprise_spin", { page: pathname })
      }
    }
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement | null
      if (form?.getAttribute("role") === "search" || pathname === "/what-can-i-make") {
        track("search_submit", { page: pathname })
      }
    }
    document.addEventListener("click", onClick)
    document.addEventListener("submit", onSubmit)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("submit", onSubmit)
    }
  }, [pathname])

  // Time on page and scroll depth, per page view.
  useEffect(() => {
    if (SKIP.some((p) => pathname.startsWith(p))) return

    let acc = 0
    let since = document.visibilityState === "visible" ? performance.now() : 0
    const sent = new Set<number>()

    const flush = (beacon: boolean) => {
      if (since) {
        acc += performance.now() - since
        since = performance.now()
      }
      const seconds = Math.round(acc / 1000)
      acc = 0
      if (seconds < 1) return
      track("page_time", { page: pathname, seconds, ...(beacon ? { transport_type: "beacon" } : {}) })
    }
    const reach = () => {
      const doc = document.documentElement
      const room = doc.scrollHeight - window.innerHeight
      const pct = room <= 50 ? 100 : ((window.scrollY + 0) / room) * 100
      for (const step of STEPS) {
        if (pct >= step - 0.5 && !sent.has(step)) {
          sent.add(step)
          track("scroll_depth", { page: pathname, percent: step })
        }
      }
    }
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        flush(true)
        since = 0
      } else {
        since = performance.now()
      }
    }
    const onLeave = () => flush(true)

    // Content loads after navigation; measure once it has settled.
    const settle = window.setTimeout(reach, 1500)
    window.addEventListener("scroll", reach, { passive: true })
    document.addEventListener("visibilitychange", onVis)
    window.addEventListener("pagehide", onLeave)
    return () => {
      window.clearTimeout(settle)
      window.removeEventListener("scroll", reach)
      document.removeEventListener("visibilitychange", onVis)
      window.removeEventListener("pagehide", onLeave)
      flush(false)
    }
  }, [pathname])

  return null
}
