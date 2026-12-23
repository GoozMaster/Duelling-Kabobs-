import type { NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/middleware"

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets (images, video, sound,
     * captions, the globe's map data), so the
     * session refresh only runs on real page/route requests.
     */
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp4|mp3|vtt|json|woff2?)$).*)",
  ],
}
