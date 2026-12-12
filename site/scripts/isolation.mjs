// Helpers for the isolation checks (task 4.6): the consent dialog region and the editor-style markers in CSS.
// The consent dialog: from its config script up to the CookieConsent module script that follows it.
const CONSENT_START = '<script type="application/json" id="hagilight-consent-config">'
const CONSENT_END = '<script type="module" src="/_astro/CookieConsent'
export function consentRegion(html) {
  const i = html.indexOf(CONSENT_START)
  const j = html.indexOf(CONSENT_END, i)
  return i < 0 || j < 0 ? null : html.slice(i, j)
}

// Markers that only the editor stylesheet produces: the `.pinshuo-editor` selector, Tailwind's `--tw-` variables, and the
// `--color-brass` theme token. A locale page's CSS must contain none of them (see cssProblems and the built-checks).
export const EDITOR_CSS_MARKERS = [/\.pinshuo-editor\b/u, /--tw-/u, /--color-brass/u]
export function cssProblems(css, file) {
  return EDITOR_CSS_MARKERS.filter((re) => re.test(css)).map((re) => `${file} contains editor style ${re}`)
}

// The stylesheets a page links, as files under dist/.
export function stylesheets(html) {
  return [...html.matchAll(/<link\b[^>]*>/gu)]
    .map(([tag]) => tag)
    .filter((tag) => /\brel="stylesheet"/u.test(tag))
    .map((tag) => /\bhref="([^"]+)"/u.exec(tag)?.[1])
    .filter(Boolean)
}

