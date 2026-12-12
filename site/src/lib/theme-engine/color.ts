// 颜色推导与对比度。逐行对应 scripts/themelib.py 的同名函数:运算顺序、取整和阈值都要一致,
// 否则浏览器里看到的颜色和生成文件会不同。所有数值从 shared/theme-rules.json 传入,这里不写常数。

export type Rgb = [number, number, number]

export interface BasePalette {
  surface: string
  text: string
  accent: string
}

export interface DeriveRules {
  poles: { white: string; black: string }
  derive: {
    darkBelowLuminance: number
    ensureSteps: number
    text: { minContrast: number }
    mute: { mix: number; minContrast: number }
    border: { mix: number }
    label: { minContrast: number }
    highlight: {
      minContrast: number
      searchSteps: number
      sameTextIfLuminanceBelowOnBlack: number
      sameTextIfLuminanceAboveOnWhite: number
      muteMix: number
      muteMinContrast: number
    }
  }
}

export interface Roles {
  dark: boolean
  surface: string
  text: string
  mute: string
  accent: string
  label: string
  hl: string
  hl_text: string
  hl_mute: string
  border: string
}

export function parseHex(s: string): Rgb {
  return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]
}

// 四舍五入,.5 向远离零的方向(与 Python 的 math.floor(v + 0.5) 一致,不用银行家舍入)。
export function toHex(c: Rgb): string {
  const q = (v: number) => Math.max(0, Math.min(255, Math.floor(v + 0.5)))
  const hex = (v: number) => q(v).toString(16).padStart(2, "0")
  return `#${hex(c[0])}${hex(c[1])}${hex(c[2])}`
}

export function lin(v: number): number {
  const x = v / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}

export function lum(c: Rgb): number {
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
}

export function contrast(a: Rgb, b: Rgb): number {
  const la = lum(a)
  const lb = lum(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export function contrastHex(a: string, b: string): number {
  return contrast(parseHex(a), parseHex(b))
}

export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t]
}

export function ensurePole(fg: Rgb, bg: Rgb, target: number, pole: Rgb, steps: number): Rgb {
  for (let step = 0; step <= steps; step++) {
    const c = mix(fg, pole, step / steps)
    if (contrast(c, bg) >= target) return c
  }
  return pole
}

export function ensure(fg: Rgb, bg: Rgb, target: number, rules: DeriveRules): Rgb {
  const white = parseHex(rules.poles.white)
  const black = parseHex(rules.poles.black)
  const pole = lum(bg) < rules.derive.darkBelowLuminance ? white : black
  return ensurePole(fg, bg, target, pole, rules.derive.ensureSteps)
}

export function deriveHighlight(fg: Rgb, accent: Rgb, rules: DeriveRules): { hl: Rgb; hlText: Rgb; hlMute: Rgb } {
  const white = parseHex(rules.poles.white)
  const black = parseHex(rules.poles.black)
  const h = rules.derive.highlight
  let best: { t: number; cand: Rgb; ht: Rgb; pole: Rgb } | null = null
  for (const pole of [white, black]) {
    const opp = pole === white ? black : white
    for (let k = 0; k <= h.searchSteps; k++) {
      const t = k / h.searchSteps
      const cand = mix(accent, opp, t)
      if (contrast(pole, cand) >= h.minContrast) {
        const sameTextOnBlack = pole === black && lum(fg) < h.sameTextIfLuminanceBelowOnBlack
        const sameTextOnWhite = pole === white && lum(fg) > h.sameTextIfLuminanceAboveOnWhite
        const samePolarity = sameTextOnBlack || sameTextOnWhite
        const ht = ensurePole(samePolarity ? fg : pole, cand, h.minContrast, pole, rules.derive.ensureSteps)
        if (best === null || t < best.t) best = { t, cand, ht, pole }
        break
      }
    }
  }
  if (best === null) throw new Error("无法推导高亮色")
  const hlMute = ensurePole(mix(best.ht, best.cand, h.muteMix), best.cand, h.muteMinContrast, best.pole, rules.derive.ensureSteps)
  return { hl: best.cand, hlText: best.ht, hlMute }
}

export function derive(base: BasePalette, rules: DeriveRules): Roles {
  const surface = parseHex(base.surface)
  const fg = parseHex(base.text)
  const accent = parseHex(base.accent)
  const dark = lum(surface) < rules.derive.darkBelowLuminance
  const text = ensure(fg, surface, rules.derive.text.minContrast, rules)
  const mute = ensure(mix(text, surface, rules.derive.mute.mix), surface, rules.derive.mute.minContrast, rules)
  const { hl, hlText, hlMute } = deriveHighlight(fg, accent, rules)
  const border = mix(surface, text, rules.derive.border.mix)
  const label = ensure(accent, surface, rules.derive.label.minContrast, rules)
  return {
    dark,
    surface: toHex(surface),
    text: toHex(text),
    mute: toHex(mute),
    accent: toHex(accent),
    label: toHex(label),
    hl: toHex(hl),
    hl_text: toHex(hlText),
    hl_mute: toHex(hlMute),
    border: toHex(border),
  }
}
