"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"

type Props = {
  counts: Array<{ name: string; count: number }>
  total: number
  active: string | null
  /** The ingredient search, carried across chip changes. */
  query?: string
}

const base =
  "inline-flex shrink-0 items-center gap-2 rounded-[var(--sk-radius-pill)] border-2 border-[var(--sk-outline)] px-4 py-1.5 text-[15px] font-semibold transition-[box-shadow,transform] duration-100 ease-[var(--sk-ease-press)]"

const idle = "bg-card hover:-translate-y-0.5 shadow-[var(--sk-shadow-press)]"
const selected = "bg-primary text-primary-foreground shadow-[var(--sk-shadow-sticker)]"
const empty = "bg-card text-muted-foreground opacity-50"

/**
 * The filter chips toggle cuisine selection. Click to select, click again to
 * revert to "All". Links handle the initial navigation and work with the back
 * button; the client-side toggle happens in the click handler.
 *
 * On phones the chips are one row that scrolls sideways out to the screen
 * edges, so the recipes start higher up the page.
 */
export function CuisineFilter({ counts, total, active, query = "" }: Props) {
  const router = useRouter()
  const row = useRef<HTMLElement>(null)

  // Keep the chosen chip in view when the row scrolls. Only the row moves:
  // scrollIntoView could move the page as well.
  useEffect(() => {
    const nav = row.current
    const chip = nav?.querySelector<HTMLElement>("[aria-current]")
    if (!nav || !chip) return
    const offset = chip.getBoundingClientRect().left - nav.getBoundingClientRect().left
    nav.scrollLeft += offset - (nav.clientWidth - chip.offsetWidth) / 2
  }, [active])

  const q = query ? `q=${encodeURIComponent(query)}` : ""
  const allHref = q ? `/recipes?${q}` : "/recipes"

  const handleCuisineClick = (e: React.MouseEvent<HTMLAnchorElement>, name: string) => {
    // If clicking an already-selected cuisine, go back to "All"
    if (active === name) {
      e.preventDefault()
      router.push(allHref)
    }
  }

  return (
    <nav
      ref={row}
      aria-label="Filter by cuisine"
      className="-mx-[var(--sk-gutter)] -my-2 flex gap-2 overflow-x-auto px-[var(--sk-gutter)] py-2 [scrollbar-width:none] sm:m-0 sm:flex-wrap sm:overflow-visible sm:p-0"
    >
      <Link
        href={allHref}
        aria-current={active ? undefined : "page"}
        className={`${base} ${active ? idle : selected}`}
      >
        All
        <span className="text-[13px] font-normal opacity-75">{total}</span>
      </Link>

      {counts.map(({ name, count }) => {
        const isActive = active === name

        // A cuisine with no recipes still shows, greyed and unlinked. The list
        // is a fixed vocabulary; a chip disappearing because its last recipe
        // was deleted is more confusing than one reading 0.
        if (count === 0) {
          return (
            <span key={name} className={`${base} ${empty}`} aria-disabled="true">
              {name}
              <span className="text-[13px] font-normal opacity-75">0</span>
            </span>
          )
        }

        return (
          <Link
            key={name}
            href={`/recipes?cuisine=${encodeURIComponent(name)}${q ? `&${q}` : ""}`}
            aria-current={isActive ? "page" : undefined}
            className={`${base} ${isActive ? selected : idle}`}
            onClick={(e) => handleCuisineClick(e, name)}
          >
            {name}
            <span className="text-[13px] font-normal opacity-75">{count}</span>
          </Link>
        )
      })}
    </nav>
  )
}
