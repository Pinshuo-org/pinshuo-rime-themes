// 编辑器版面检查(任务 6.2):十种语言的编辑器,在 320、768、1024、1280 四个宽度下,检查有没有横向溢出、控件文字被裁切、按钮高度不够。
// 每个语言看两个状态:初始状态,以及一个不合法颜色的错误状态(错误文字是面板里最长的文字之一)。
// 只检查 DOM 的几何关系,不检查视觉效果;结果要记录在 docs/decisions/0001 里。
//
// 用法(先 pnpm run build):
//   node scripts/layout-check.mjs
// 需要 playwright-core 和一个 Chromium:
//   PLAYWRIGHT_CORE_ENTRY  playwright-core 的入口文件(index.mjs)的绝对路径;不设则按模块名解析
//   CHROME_PATH            Chromium 可执行文件;不设则用 Playwright 自带的浏览器
// 有问题时退出码为 1。
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, normalize, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parse } from "yaml"

const SITE = fileURLToPath(new URL("..", import.meta.url))
const DIST = resolve(SITE, "dist")
const WIDTHS = [320, 768, 1024, 1280]
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".txt": "text/plain", ".xml": "application/xml", ".ico": "image/x-icon" }

const hagi = parse(readFileSync(resolve(SITE, "hagi18n.yaml"), "utf8"))
const LOCALES = [hagi.baseLocale, ...hagi.targetLocales]

if (!existsSync(DIST)) {
  console.error("dist/ 不存在,先运行 pnpm run build")
  process.exit(2)
}

// 只服务 dist/ 下的文件;目录请求取 index.html(与 trailingSlash: "always" 一致)。
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname)
  let file = normalize(join(DIST, path))
  if (!file.startsWith(DIST)) return res.writeHead(403).end()
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html")
  if (!existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" })
  createReadStream(file).pipe(res)
})
await new Promise((ok) => server.listen(0, "127.0.0.1", ok))
const { port } = server.address()

const pw = await import(process.env.PLAYWRIGHT_CORE_ENTRY ? pathToFileURL(process.env.PLAYWRIGHT_CORE_ENTRY).href : "playwright-core").catch((e) => {
  console.error("找不到 playwright-core。设置 PLAYWRIGHT_CORE_ENTRY 指向它的入口文件。", e.message)
  process.exit(2)
})
const browser = await pw.chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined })

// 页面内运行:返回所有问题的描述。
const PROBLEMS = `(() => {
  const out = []
  const vw = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > vw + 1) out.push("page scrolls sideways: " + document.documentElement.scrollWidth + "px > " + vw + "px")
  const scroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true } return false }
  const name = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + " \\"" + (el.textContent || "").trim().slice(0, 40) + "\\""
  for (const el of document.querySelectorAll("main button, main label, main th, main td, main legend, main h1, main h2, main h3, main p, main li, main summary, main figcaption, main output, main span")) {
    const cs = getComputedStyle(el)
    if (cs.display === "none" || cs.visibility === "hidden" || cs.display === "inline") continue
    const r = el.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) continue
    if (scroller(el)) continue
    if (r.right > vw + 1) out.push("past the right edge: " + name(el))
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) out.push("text wider than its box: " + name(el) + " " + el.scrollWidth + ">" + el.clientWidth)
    if (el.tagName === "BUTTON" && el.scrollHeight > el.clientHeight + 1) out.push("button text taller than its box: " + name(el))
  }
  return out
})()`

const failures = []
let checked = 0
try {
  for (const locale of LOCALES) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await context.newPage()
      const errors = []
      page.on("pageerror", (e) => errors.push(`page error: ${e.message}`))
      await page.goto(`http://127.0.0.1:${port}/editor/${locale}/`, { waitUntil: "load" })
      await page.waitForSelector("#theme-picker")
      const initial = await page.evaluate(PROBLEMS)
      // 错误状态:不合法颜色触发错误文字。
      await page.fill("#light-accent", "not a colour")
      await page.waitForSelector("#light-accent-error[role=alert]")
      const invalid = await page.evaluate(PROBLEMS)
      for (const [state, list] of [["initial", initial], ["invalid colour", invalid], ["runtime", errors]]) {
        for (const p of list) failures.push({ locale, width, state, problem: p })
      }
      checked++
      await context.close()
      console.log(`${locale} ${width}px: ${initial.length + invalid.length + errors.length} problem(s)`)
    }
  }
} finally {
  await browser.close()
  server.close()
}

if (failures.length > 0) {
  console.error(`\n${failures.length} layout problem(s):`)
  for (const f of failures.slice(0, 60)) console.error(`  ${f.locale} ${f.width}px [${f.state}] ${f.problem}`)
  process.exit(1)
}
console.log(`layout check passed: ${checked} page states (${LOCALES.length} locales × ${WIDTHS.length} widths × 2 states)`)
