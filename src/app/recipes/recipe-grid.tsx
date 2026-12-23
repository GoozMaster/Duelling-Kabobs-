"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState, useTransition } from "react"

import { RecipeCard } from "@/components/recipe-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { RecipeSummary } from "@/lib/recipe-browse"

import { loadMoreRecipes } from "./actions"

type Props = {
  initial: RecipeSummary[]
  initialHasMore: boolean
  cuisine: string | null
  subcategory: string | null
  isAdminViewer: boolean
}

export function RecipeGrid({
  initial,
  initialHasMore,
  cuisine,
  subcategory,
  isAdminViewer,
}: Props) {
  // What the grid is showing, for its empty and end-of-list messages.
  const scope = subcategory ?? cuisine
  const [recipes, setRecipes] = useState(initial)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [isAdmin, setIsAdmin] = useState(isAdminViewer)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const sentinel = useRef<HTMLDivElement>(null)
  const loadingRef = useRef(false)

  // No effect resets this state when the filter changes: page.tsx passes
  // key={cuisine} so the component remounts and useState re-seeds from props.
  // Syncing props into state in an effect would be a second, redundant
  // mechanism — and one render behind.

  const loadMore = useCallback(() => {
    // A ref, not the `pending` flag: the observer can fire again before React
    // has re-rendered with pending=true, which would request the same page
    // twice and paint duplicates.
    if (loadingRef.current || !hasMore) return

    const last = recipes[recipes.length - 1]
    if (!last) return

    loadingRef.current = true
    setError(null)

    startTransition(async () => {
      try {
        const page = await loadMoreRecipes(cuisine, subcategory, last.title)
        setRecipes((current) => {
          // Guard against a duplicate arriving anyway — cheap, and a repeated
          // React key is a far worse symptom than a wasted request.
          const seen = new Set(current.map((recipe) => recipe.id))
          return [...current, ...page.recipes.filter((r) => !seen.has(r.id))]
        })
        setHasMore(page.hasMore)
        setIsAdmin(page.isAdminViewer)
      } catch {
        // hasMore stays true, so the button is still there to try again with.
        setError("Could not load more recipes.")
      } finally {
        loadingRef.current = false
      }
    })
  }, [cuisine, subcategory, hasMore, recipes])

  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore()
      },
      { rootMargin: "400px" }, // start fetching before it is actually in view
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, loadMore])

  if (recipes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[var(--sk-radius-lg)] border-[3px] border-[var(--sk-outline)] bg-[var(--sk-surface-raised)] px-4 py-12 text-center text-lg">
        <p>
          {scope
            ? `No ${scope} recipes yet.`
            : "No recipes yet. They will show up here as they are added."}
        </p>
        {/* A filtered dead end needs a way back out that isn't the chip row
            scrolled away above it. */}
        {scope && (
          <Link
            href="/recipes"
            className="text-foreground text-sm font-medium underline underline-offset-4"
          >
            See all recipes
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            <RecipeCard
              id={recipe.id}
              title={recipe.title}
              cuisine={recipe.cuisine}
              /* Admin-only. Every imported recipe is flagged, so showing this
                 publicly would put a "needs review" badge on nearly all of them. */
              meta={
                isAdmin && recipe.needs_review ? (
                  <Badge variant="destructive">Needs review</Badge>
                ) : null
              }
            />
          </li>
        ))}
      </ul>

      {error && (
        <p role="status" className="text-destructive text-center text-sm">
          {error}
        </p>
      )}

      {hasMore ? (
        <div className="flex flex-col items-center gap-2">
          {/* The observer drives this button rather than replacing it: an
              observer alone is unreachable by keyboard and does nothing without
              JavaScript. */}
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-[var(--sk-radius-pill)] border-[3px] border-[var(--sk-outline)] px-6 text-base font-semibold"
            onClick={loadMore}
            disabled={pending}
          >
            {pending ? "Loading…" : "Load more"}
          </Button>
          <div ref={sentinel} aria-hidden className="h-px w-full" />
        </div>
      ) : (
        <p className="text-muted-foreground text-center text-sm">
          That is all {recipes.length} {recipes.length === 1 ? "recipe" : "recipes"}
          {scope ? ` in ${scope}` : ""}.
        </p>
      )}
    </div>
  )
}
