// Static-output checks (task 4.5). The site is a plain static build: no adapter, no server output, no endpoint or request-time code.
// The editor's sources make no network call, so generating and downloading files never leaves the page. These are pure functions;
// the site test feeds them the real files (and fixtures that add an adapter, an endpoint or a fetch call).

const SERVER_CONFIG = [/\badapter\s*:/u, /\boutput\s*:\s*["'](?:server|hybrid)["']/u]
// A static GET endpoint (robots.txt, sitemap.xml) takes only { site } and is prerendered to a file, so it is allowed. What makes
// code run on the server at request time: prerender = false, a non-GET handler, or a handler that reads the request context.
const SERVER_SOURCE = [
  /export\s+const\s+prerender\s*=\s*false\b/u,
  /export\s+(?:async\s+)?function\s+(?:POST|PUT|PATCH|DELETE|ALL)\b/u,
  /export\s+const\s+(?:POST|PUT|PATCH|DELETE|ALL)\b/u,
  /\(\s*\{[^)]*\b(?:request|cookies|locals)\b[^)]*\}/u,
  /\bAstro\.(?:request|locals|cookies)\b/u,
]
const SERVER_OUTPUT = ["server", "_worker.js", "functions", "_routes.json", "_middleware.js"]
// Anything that sends or fetches data: the editor's generate and download paths must stay local (Blob and the clipboard only).
const NETWORK = /\bfetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\b|\bWebSocket\b|\bEventSource\b/u

// config: the text of astro.config.mjs; sources: [{ path, text }] of the site's source; distEntries: names at the top of dist/.
export function serverProblems({ config = "", sources = [], distEntries = [] }) {
  const problems = []
  for (const re of SERVER_CONFIG) if (re.test(config)) problems.push(`astro.config.mjs matches ${re} (an adapter or server output)`)
  for (const { path: file, text } of sources) {
    for (const re of SERVER_SOURCE) if (re.test(text)) problems.push(`${file} matches ${re} (server code)`)
  }
  for (const entry of distEntries) if (SERVER_OUTPUT.includes(entry)) problems.push(`dist/${entry}: server output`)
  return problems
}

// sources: [{ path, text }] of the editor's own code (its page, its components and the theme engine).
export function networkProblems(sources) {
  return sources.filter(({ text }) => NETWORK.test(text)).map(({ path: file }) => `${file} calls a network API`)
}
