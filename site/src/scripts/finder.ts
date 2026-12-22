// Progressive enhancement for the theme wall: search, colour-family chips, colour search, sorting, the light/dark
// swap and the detail tray. The download links live in the detail tray, which this script fills from data attributes.
// No network requests, no storage except the saved light/dark choice, no tracking.

type Mode = "light" | "dark"
type SortKey = "mixed" | "hue" | "name" | "contrast"

const root = document.documentElement
const form = document.querySelector<HTMLFormElement>("[data-finder]")
const wall = document.querySelector<HTMLUListElement>("#wall")

if (form && wall) init(form, wall)

function fmt(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/gu, (_, key: string) => String(values[key] ?? ""))
}

// ---------- colour maths (OKLab, for "find themes near this colour") ----------

function hexToOklab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  const lin = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const r = lin((n >> 16) & 255)
  const g = lin((n >> 8) & 255)
  const b = lin(n & 255)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

// "#abc", "#aabbcc" (the # is required, so a word such as "facade" stays a text search) -> "#aabbcc", else null.
function parseColor(input: string): string | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(input.trim())
  if (!m) return null
  const h = m[1].toLowerCase()
  return "#" + (h.length === 3 ? [...h].map((c) => c + c).join("") : h)
}

// ---------- init ----------

function init(form: HTMLFormElement, wall: HTMLUListElement) {
  const q = form.querySelector<HTMLInputElement>("#q")!
  const pick = form.querySelector<HTMLInputElement>("#pick")!
  const sortSelect = form.querySelector<HTMLSelectElement>("#sort")!
  const status = form.querySelector<HTMLElement>("#status")!
  const chips = [...form.querySelectorAll<HTMLButtonElement>(".chip")]
  const modeButtons = [...form.querySelectorAll<HTMLButtonElement>(".swap button")]
  const guide = document.querySelector<HTMLElement>("[data-guide]")
  const empty = document.querySelector<HTMLElement>("[data-empty]")!
  const emptyTitle = empty.querySelector<HTMLElement>("[data-empty-title]")!
  const items = [...wall.querySelectorAll<HTMLLIElement>("li.drawer[data-id]")]
  const addSlot = wall.querySelector<HTMLLIElement>("[data-add]")
  const total = items.length
  const t = form.dataset
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)")
  const dark = matchMedia("(prefers-color-scheme: dark)")

  const state = { q: "", hues: new Set<string>(), sort: "mixed" as SortKey, learned: false }
  const labOf = new Map<HTMLLIElement, { l: [number, number, number]; d: [number, number, number] }>()
  for (const li of items) labOf.set(li, { l: hexToOklab(li.dataset.accentL!), d: hexToOklab(li.dataset.accentD!) })
  const byId = new Map(items.map((li) => [li.dataset.id!, li]))

  const currentMode = (): Mode => (root.getAttribute("data-mode") as Mode | null) ?? (dark.matches ? "dark" : "light")

  // ----- light / dark swap -----

  function syncModeButtons() {
    const mode = currentMode()
    for (const b of modeButtons) b.setAttribute("aria-pressed", String(b.dataset.mode === mode))
  }
  function setMode(mode: Mode) {
    const apply = () => {
      root.setAttribute("data-mode", mode)
      try {
        localStorage.setItem("pinshuo-mode", mode)
      } catch {
        /* storage blocked: the choice lasts for this page only */
      }
      syncModeButtons()
      if (state.sort === "contrast" || colorQuery()) refresh(false)
    }
    // The wall fades to the other colourway instead of flipping; without View Transitions, or with reduced motion, it flips.
    if (mode !== currentMode() && "startViewTransition" in document && !reduceMotion.matches) {
      root.dataset.vt = "mode"
      const transition = (document as Document & { startViewTransition: (cb: () => void) => { finished: Promise<void> } }).startViewTransition(apply)
      const done = () => delete root.dataset.vt
      transition.finished.then(done, done)
    } else apply()
  }
  for (const b of modeButtons) b.addEventListener("click", () => setMode(b.dataset.mode as Mode))
  dark.addEventListener("change", () => {
    if (!root.getAttribute("data-mode")) {
      syncModeButtons()
      if (state.sort === "contrast" || colorQuery()) refresh(false)
    }
  })
  syncModeButtons()

  // ----- filtering and ordering -----

  const colorQuery = () => parseColor(state.q)

  function matchesText(li: HTMLLIElement, tokens: string[]) {
    const hay = li.dataset.q!
    return tokens.every((token) => hay.includes(token))
  }

  function compute() {
    const color = colorQuery()
    const tokens = color ? [] : state.q.trim().toLowerCase().split(/\s+/u).filter(Boolean)
    const textHits = items.filter((li) => matchesText(li, tokens))
    const hits = textHits.filter((li) => state.hues.size === 0 || state.hues.has(li.dataset.hue!))
    const mode = currentMode()
    let ordered: HTMLLIElement[]
    if (color) {
      const target = hexToOklab(color)
      const dist = (li: HTMLLIElement) => {
        const [l, a, b] = labOf.get(li)![mode === "dark" ? "d" : "l"]
        return (l - target[0]) ** 2 + (a - target[1]) ** 2 + (b - target[2]) ** 2
      }
      ordered = [...hits].sort((x, y) => dist(x) - dist(y))
    } else if (state.sort === "name") {
      ordered = [...hits].sort((x, y) => x.dataset.name!.localeCompare(y.dataset.name!, document.documentElement.lang))
    } else if (state.sort === "contrast") {
      const key = mode === "dark" ? "contrastD" : "contrastL"
      ordered = [...hits].sort((x, y) => Number(y.dataset[key]) - Number(x.dataset[key]))
    } else if (state.sort === "hue") {
      ordered = [...hits].sort((x, y) => Number(x.dataset.hue === "neutral") - Number(y.dataset.hue === "neutral") ||
        Number(x.dataset.hueDeg) - Number(y.dataset.hueDeg) || x.dataset.id!.localeCompare(y.dataset.id!))
    } else {
      ordered = hits
    }
    return { color, textHits, hits: new Set(hits), ordered }
  }

  function render(result: ReturnType<typeof compute>) {
    const { ordered, hits, textHits } = result
    for (const li of items) li.hidden = !hits.has(li)
    // Re-append in order. Hidden drawers keep their place after the visible ones.
    const frag = document.createDocumentFragment()
    for (const li of ordered) frag.append(li)
    for (const li of items) if (!hits.has(li)) frag.append(li)
    if (addSlot) frag.append(addSlot)
    wall.append(frag)
    const filtering = state.q.trim() !== "" || state.hues.size > 0
    if (addSlot) addSlot.hidden = filtering
    // The start-here guide steps aside once the visitor is searching or has opened a drawer, and returns when the wall is whole again.
    if (guide) guide.hidden = filtering || state.learned
    empty.hidden = hits.size > 0
    emptyTitle.textContent = fmt(t.tEmpty!, { q: state.q.trim() })
    status.textContent = result.color
      ? fmt(t.tColor!, { hex: result.color })
      : fmt(hits.size === total ? t.tAll! : t.tSome!, { a: hits.size, b: total })
    // Chip counts follow the text query, so a chip with nothing behind it reads as empty.
    for (const chip of chips) {
      const n = textHits.filter((li) => li.dataset.hue === chip.dataset.hue).length
      chip.querySelector("[data-count]")!.textContent = String(n)
      chip.classList.toggle("none", n === 0)
      chip.setAttribute("aria-pressed", String(state.hues.has(chip.dataset.hue!)))
    }
  }

  // Drawers that stay visible slide to their new place (View Transitions); the rest fade. Limited to what is on screen.
  function animated(update: () => void) {
    const canMorph = "startViewTransition" in document && !reduceMotion.matches
    if (!canMorph) return update()
    const named: HTMLElement[] = []
    const mark = () => {
      for (const li of items) {
        if (li.hidden) continue
        const r = li.getBoundingClientRect()
        if (r.bottom < -80 || r.top > innerHeight + 80 || named.length > 60) continue
        li.style.viewTransitionName = `d${li.dataset.index}`
        named.push(li)
      }
    }
    mark()
    const transition = (document as Document & { startViewTransition: (cb: () => void) => { finished: Promise<void> } }).startViewTransition(() => {
      for (const li of named) li.style.viewTransitionName = ""
      named.length = 0
      update()
      mark()
    })
    const clear = () => {
      for (const li of items) li.style.viewTransitionName = ""
    }
    transition.finished.then(clear, clear)
  }

  function writeUrl() {
    const url = new URL(location.href)
    const set = (key: string, value: string | null) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key))
    set("q", state.q.trim() || null)
    set("hue", state.hues.size ? [...state.hues].join(",") : null)
    set("sort", state.sort === "hue" ? null : state.sort)
    history.replaceState(null, "", url)
  }

  function refresh(animate = true) {
    const result = compute()
    if (animate) animated(() => render(result))
    else render(result)
    writeUrl()
  }

  // ----- inputs -----

  let timer = 0
  q.addEventListener("input", () => {
    state.q = q.value
    const c = parseColor(q.value)
    if (c) pick.value = c
    clearTimeout(timer)
    timer = window.setTimeout(() => refresh(), 70)
  })
  q.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && q.value) {
      q.value = ""
      state.q = ""
      refresh()
      e.stopPropagation()
    }
  })
  form.addEventListener("submit", (e) => e.preventDefault())
  pick.addEventListener("input", () => {
    q.value = pick.value
    state.q = pick.value
    refresh()
  })
  for (const chip of chips) {
    chip.addEventListener("click", () => {
      const hue = chip.dataset.hue!
      if (state.hues.has(hue)) state.hues.delete(hue)
      else state.hues.add(hue)
      refresh()
    })
  }
  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value as SortKey
    if (colorQuery()) {
      q.value = ""
      state.q = ""
    }
    refresh()
  })
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-try]")) {
    button.addEventListener("click", () => {
      const value = button.dataset.try!
      q.value = value
      state.q = value
      state.hues.clear()
      const c = parseColor(value)
      if (c) pick.value = c
      refresh()
    })
  }
  empty.querySelector("[data-reset]")!.addEventListener("click", () => {
    q.value = ""
    state.q = ""
    state.hues.clear()
    refresh()
    q.focus()
  })
  addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
    const target = e.target as HTMLElement
    if (target.closest("input, textarea, select, [contenteditable]") || (document.querySelector<HTMLDialogElement>("[data-tray]")?.open ?? false)) return
    e.preventDefault()
    q.focus()
    q.select()
  })

  // ----- restore state from the URL -----

  const params = new URLSearchParams(location.search)
  if (params.get("q")) {
    q.value = params.get("q")!
    state.q = q.value
    const c = parseColor(q.value)
    if (c) pick.value = c
  }
  for (const h of (params.get("hue") ?? "").split(",")) if (chips.some((c) => c.dataset.hue === h)) state.hues.add(h)
  const sortParam = params.get("sort")
  if (sortParam === "name" || sortParam === "contrast") {
    state.sort = sortParam
    sortSelect.value = sortParam
  }
  if (state.q || state.hues.size || state.sort !== "hue") render(compute())

  initTray(items, byId, t, () => items.filter((li) => !li.hidden), currentMode, () => {
    state.learned = true
    if (guide) guide.hidden = true
  })
}

// ---------- the detail tray ("the drawer pulled open") ----------

const ROLE_ORDER = ["surface", "text", "mute", "accent", "label", "hl", "hlText", "hlMute", "border"] as const
const VAR_OF = ["s", "t", "m", "a", "l", "h", "ht", "hm", "b"] as const

type Platform = "weasel" | "squirrel" | "fcitx5"

// The visitor's own system, so the matching download and install step can be marked. Phones and unknown systems get no mark.
function detectPlatform(): Platform | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } }
  const ua = nav.userAgent ?? ""
  if (nav.userAgentData?.mobile || /Android|iPhone|iPad|iPod/u.test(ua)) return null
  const os = nav.userAgentData?.platform || nav.platform || ua
  if (/win/iu.test(os)) return "weasel"
  if (/mac/iu.test(os)) return "squirrel"
  if (/Linux|X11|CrOS/u.test(os)) return "fcitx5"
  return null
}

function initTray(items: HTMLLIElement[], byId: Map<string, HTMLLIElement>, t: DOMStringMap, visible: () => HTMLLIElement[], currentMode: () => Mode, onOpen: () => void) {
  const found = document.querySelector<HTMLDialogElement>("[data-tray]")
  if (!found) return
  const tray: HTMLDialogElement = found
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)")
  const $ = <T extends HTMLElement>(sel: string) => tray.querySelector<T>(sel)!
  let current: HTMLLIElement | null = null
  let opener: HTMLElement | null = null

  // The visitor's own platform: its download links and install row are marked "your system" and the links come first.
  const mine = detectPlatform()
  if (mine) tray.querySelectorAll<HTMLElement>(`[data-platform="${mine}"]`).forEach((el) => el.setAttribute("data-yours", ""))
  const live = $("[data-tray-live]")

  function fill(li: HTMLLIElement) {
    current = li
    $("[data-tray-name]").textContent = li.dataset.name!
    $("[data-tray-id]").textContent = li.dataset.id!
    $("[data-tray-hue]").textContent = li.dataset.hueLabel!
    for (const mode of ["l", "d"] as const) {
      const colors = (mode === "l" ? li.dataset.l! : li.dataset.d!).split(",")
      const spec = $<HTMLElement>(`[data-spec-win="${mode === "l" ? "light" : "dark"}"]`)
      VAR_OF.forEach((v, i) => spec.style.setProperty(`--${v}`, colors[i]))
      tray.querySelectorAll<HTMLButtonElement>(`.hex[data-role-mode="${mode}"]`).forEach((btn) => {
        const i = Number(btn.dataset.roleIndex)
        btn.dataset.value = colors[i]
        btn.querySelector("code")!.textContent = colors[i]
        btn.querySelector<HTMLElement>("i")!.style.background = colors[i]
        btn.setAttribute("aria-label", `${t.tCopy}: ${ROLE_ORDER[i]} ${colors[i]}`)
      })
    }
    $("[data-spec-ratio=light]").textContent = li.dataset.contrastL!
    $("[data-spec-ratio=dark]").textContent = li.dataset.contrastD!
    $("[data-spec-hl=light]").textContent = li.dataset.hlContrastL!
    $("[data-spec-hl=dark]").textContent = li.dataset.hlContrastD!
    $<HTMLAnchorElement>("[data-dl=weasel]").href = li.dataset.dlWeasel!
    $<HTMLAnchorElement>("[data-dl=squirrel]").href = li.dataset.dlSquirrel!
    $<HTMLAnchorElement>("[data-dl=linux-light]").href = li.dataset.dlLinuxLight!
    $<HTMLAnchorElement>("[data-dl=linux-dark]").href = li.dataset.linuxDark!
    $<HTMLAnchorElement>("[data-dl=pinshuo]").href = li.dataset.dlPinshuo!
    const editor = $<HTMLAnchorElement>("[data-editor]")
    editor.href = `${editor.dataset.editorBase}?from=${encodeURIComponent(li.dataset.id!)}`
    tray.querySelectorAll(".idslot").forEach((el) => (el.textContent = li.dataset.id!))
  }

  function show(li: HTMLLIElement, from?: HTMLElement | null) {
    fill(li)
    opener = from ?? null
    const mode = currentMode()
    const face = li.querySelector<HTMLElement>(`.face[data-face="${mode}"]`) ?? li.querySelector<HTMLElement>(".face")
    const target = $<HTMLElement>(`[data-spec-win="${mode}"]`)
    const animate = !reduceMotion.matches && !tray.open
    const openNow = () => {
      if (!tray.open) tray.showModal()
      // The candidates drop in once per opening, after the drawer's window has grown into place. Next/previous theme does not replay it.
      if (animate) {
        tray.style.setProperty("--drop-base", "startViewTransition" in document && face ? "260ms" : "0ms")
        tray.classList.add("drop")
      }
    }
    onOpen()
    if ("startViewTransition" in document && !reduceMotion.matches && face && !tray.open) {
      // The drawer's window and the tray's big window share one transition name, so the window grows out of its drawer.
      face.style.viewTransitionName = "specimen"
      ;(document as Document & { startViewTransition: (cb: () => void) => unknown }).startViewTransition(() => {
        face.style.removeProperty("view-transition-name")
        target.style.viewTransitionName = "specimen"
        openNow()
      })
      tray.addEventListener("close", () => target.style.removeProperty("view-transition-name"), { once: true })
    } else openNow()
    history.replaceState(null, "", `#${li.dataset.id}`)
  }

  function step(delta: number) {
    const list = visible()
    const index = current ? list.indexOf(current) : -1
    if (list.length === 0) return
    const next = list[(index + delta + list.length) % list.length]
    fill(next)
    opener = next.querySelector<HTMLElement>(".open")
    history.replaceState(null, "", `#${next.dataset.id}`)
  }

  for (const li of items) {
    li.querySelector<HTMLButtonElement>(".open")!.addEventListener("click", (e) => show(li, e.currentTarget as HTMLElement))
  }
  $("[data-close]").addEventListener("click", () => tray.close())
  $("[data-prev]").addEventListener("click", () => step(-1))
  $("[data-next]").addEventListener("click", () => step(1))
  tray.addEventListener("click", (e) => {
    if (e.target === tray) tray.close()
  })
  tray.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") step(-1)
    else if (e.key === "ArrowRight") step(1)
  })
  tray.addEventListener("close", () => {
    tray.classList.remove("drop")
    history.replaceState(null, "", location.pathname + location.search)
    opener?.focus()
  })

  async function copy(text: string, button: HTMLElement, idleLabel: () => string, doneLabel: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return
    }
    const label = button.querySelector("code") ?? button
    const before = label.textContent
    label.textContent = doneLabel
    live.textContent = doneLabel
    button.classList.remove("copied")
    void button.offsetWidth // restart the swatch pop when copied again
    button.classList.add("copied")
    setTimeout(() => {
      label.textContent = button.querySelector("code") ? before : idleLabel()
      button.classList.remove("copied")
      live.textContent = ""
    }, 1200)
  }
  tray.querySelectorAll<HTMLButtonElement>(".hex").forEach((btn) => btn.addEventListener("click", () => void copy(btn.dataset.value!, btn, () => "", t.tCopied!)))
  // After a download starts, point at the install step for that platform: a brass tint that fades once (static with reduced motion).
  tray.querySelectorAll<HTMLAnchorElement>("[data-dl]").forEach((link) =>
    link.addEventListener("click", () => {
      const row = tray.querySelector<HTMLElement>(`.how li[data-platform="${link.dataset.platform}"]`)
      if (!row) return
      row.classList.remove("nudge")
      void row.offsetWidth
      row.classList.add("nudge")
      row.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" })
    })
  )
  tray.addEventListener("close", () => tray.querySelectorAll(".how .nudge").forEach((el) => el.classList.remove("nudge")))
  const share = $<HTMLButtonElement>("[data-share]")
  const shareLabel = share.textContent!
  share.addEventListener("click", () => void copy(location.href, share, () => shareLabel, t.tCopied!))

  const hash = decodeURIComponent(location.hash.slice(1))
  const fromHash = byId.get(hash)
  if (fromHash) {
    onOpen()
    fill(fromHash)
    tray.showModal()
  }
}
