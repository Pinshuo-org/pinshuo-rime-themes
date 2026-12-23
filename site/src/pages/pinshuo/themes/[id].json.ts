import type { APIRoute, GetStaticPaths } from "astro"
import { pinshuoThemeFile, pinshuoThemes } from "@/lib/pinshuo-index.ts"

// One Pinshuo theme file per theme, byte for byte the repository's pinshuo/<id>.json (checked after the build).
export const getStaticPaths = (() => pinshuoThemes().map((theme) => ({ params: { id: theme.id }, props: { theme } }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) =>
  new Response(pinshuoThemeFile((props as { theme: Parameters<typeof pinshuoThemeFile>[0] }).theme), {
    headers: { "content-type": "application/json; charset=utf-8" },
  })
