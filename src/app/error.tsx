"use client"

import Image from "next/image"
import Link from "next/link"

import { scenes } from "@/components/home/logos"

const btn =
  "border-border inline-flex cursor-pointer items-center capitalize rounded-[var(--sk-radius-pill)] border-[3px] px-5 py-2.5 text-base font-semibold shadow-[var(--sk-shadow-sticker)] transition-[box-shadow,transform] duration-100 ease-[var(--sk-ease-press)] hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[var(--sk-shadow-pop)] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--sk-focus-ring)] focus-visible:outline-solid"

/**
 * Shown when a page fails to load, in the same layout as the not-found page.
 *
 * No SiteNav or SiteFooter: an error boundary has to be a client component, and
 * the nav reads the session on the server. The buttons are the ways on.
 */
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="page-wrap flex flex-1 flex-col items-center justify-center gap-10 py-16 text-center sm:flex-row sm:text-left">
      <Image
        src={scenes.downWithHunger}
        alt=""
        width={220}
        height={220}
        className="border-border w-44 shrink-0 rounded-[var(--sk-radius-lg)] border-4 shadow-[var(--sk-shadow-pop)] sm:w-56"
      />
      <div className="flex flex-col items-center gap-4 sm:items-start">
        <h1 className="font-display text-5xl leading-none [-webkit-text-stroke:3px_var(--sk-outline)] [paint-order:stroke_fill] text-[var(--sk-yellow)] sm:text-6xl">
          Something burned
        </h1>
        <p className="max-w-[40ch] text-lg leading-relaxed">
          This page didn&apos;t load. Try again, and if it still won&apos;t come up,
          give it a few minutes.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => retry()}
            className={`${btn} bg-primary text-primary-foreground`}
          >
            Try again
          </button>
          <Link href="/" className={`${btn} bg-card`}>
            Go to the home page
          </Link>
        </div>
      </div>
    </main>
  )
}
