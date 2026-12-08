import { sendGAEvent } from "@next/third-parties/google"

/** Send a Google Analytics event. Does nothing when no GA ID is set. */
export function track(name: string, params: Record<string, string | number> = {}) {
  if (!process.env.NEXT_PUBLIC_GA_ID || typeof window === "undefined") return
  sendGAEvent("event", name, params)
}
