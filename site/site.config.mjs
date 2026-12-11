// The one place that holds the site domain, the preview image host and the project links.
// Served by the Cloudflare Worker `pinshuo-rime-themes` on this custom domain (see AGENTS.md, deployment status).
export const SITE_URL = "https://rime-themes.hagicode.com"
export const SITE_BASE = "/"

// Where the preview AVIF files are served from: a public R2 bucket behind its own custom domain. Override at build
// time with PUBLIC_PREVIEW_BASE_URL (for example a local server while the bucket is not ready).
// Bucket `pinshuo-rime-themes` in R2, custom domain below. A picture shows only when src/data/previews.json lists it.
export const PREVIEW_BASE_URL = "https://rime-themes-img.hagicode.com"

export const ORG_URL = "https://github.com/Pinshuo-org"
export const REPO_URL = "https://github.com/Pinshuo-org/pinshuo-rime-themes"
export const ISSUES_URL = "https://github.com/Pinshuo-org/pinshuo-rime-themes/issues"
export const PRODUCT_URL = "https://github.com/Pinshuo-org/pinshuo"
export const DOCS_URL = "https://pinshuo.hagicode.com"
