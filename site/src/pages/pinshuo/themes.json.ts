import type { APIRoute } from "astro"
import { buildPinshuoIndex } from "@/lib/pinshuo-index.ts"

// The Pinshuo theme index (see src/lib/pinshuo-index.ts): one static JSON file the Pinshuo client searches and installs from.
export const GET: APIRoute = ({ site }) =>
  new Response(`${JSON.stringify(buildPinshuoIndex(site ?? "https://rime-themes.hagicode.com/"), null, 2)}\n`, {
    headers: { "content-type": "application/json; charset=utf-8" },
  })
