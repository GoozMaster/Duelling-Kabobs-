import type { Metadata } from "next"

import { SiteFooter } from "@/components/site-footer/site-footer"
import { SiteNav } from "@/components/site-nav/site-nav"
import { cuisineCounts } from "@/lib/recipe-browse"
import { createPublicClient } from "@/lib/supabase/public"

import { CuisineTiles } from "./cuisine-tiles"
import { Globe } from "./globe"
import s from "./by-cuisine.module.css"

export const metadata: Metadata = {
  title: "By cuisine",
  description: "Turn the globe, or pick a cuisine from the list.",
}

/**
 * The page itself renders per request, because the nav reads the session. This
 * lets the counts, read through the cookie-free client, be reused for up to
 * five minutes. Saving a recipe clears them at once.
 */
export const revalidate = 300

export default async function ByCuisinePage() {
  const supabase = createPublicClient()
  const { counts, total } = await cuisineCounts(supabase)

  return (
    <>
      <SiteNav />
      <main className="page-wrap flex flex-col gap-8 py-10 lg:py-14">
        <header className="flex flex-col gap-3">
          <h1 className="font-display text-[clamp(40px,5vw,64px)] leading-none">
            Recipes by cuisine
          </h1>
          <p className="max-w-[60ch] text-lg">
            {total} recipes across {counts.filter((c) => c.count > 0).length}{" "}
            cuisines. Spin the globe and click a country, or pick a cuisine from the list.
          </p>
        </header>

        {/* Order flips at the breakpoint: on a phone a 640px globe is the worst
            way to pick a cuisine, so the tiles come first there. */}
        <div className={s.layout}>
          <div className={s.globeSlot}>
            <Globe counts={counts} />
          </div>
          <div className={s.tilesSlot}>
            <CuisineTiles counts={counts} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
