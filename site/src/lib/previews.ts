import manifest from "@/data/previews.json"
import { PREVIEW_BASE_URL } from "../../site.config.mjs"

export type Mode = "light" | "dark"

export interface Preview {
  url: string
  width: number
  height: number
}

// The preview host. PUBLIC_PREVIEW_BASE_URL overrides it at build time, for a local check before the bucket exists.
const base = (import.meta.env.PUBLIC_PREVIEW_BASE_URL || PREVIEW_BASE_URL).replace(/\/+$/u, "")

// A preview exists only when src/data/previews.json lists it, and the list is written after the upload succeeded.
// Without an entry the page shows the colour swatches alone, never a broken picture.
export function previewFor(id: string, mode: Mode, entries: Record<string, { key: string; width: number; height: number } | undefined> = manifest.entries): Preview | null {
  const entry = entries[`${id}/${mode}`]
  if (!entry) return null
  return { url: `${base}/${entry.key}`, width: entry.width, height: entry.height }
}
