// 任务 3.2:TypeScript 引擎推导出的颜色角色与生成文件(金样本)逐项相等;对比度与 scripts/themelib.py 的结果相同。
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"

import { parse } from "yaml"

import { contrastHex, derive } from "../../src/lib/theme-engine/color.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "../../../")
const rules = JSON.parse(readFileSync(join(repo, "shared/theme-rules.json"), "utf8"))
const themeIds = readdirSync(join(repo, "themes")).sort()

// Rime 的 0xBBGGRR 整数 -> #rrggbb
const fromBgr = (v) => `#${(v & 0xff).toString(16).padStart(2, "0")}${((v >> 8) & 0xff).toString(16).padStart(2, "0")}${((v >> 16) & 0xff).toString(16).padStart(2, "0")}`

function loadTheme(id) {
  return parse(readFileSync(join(repo, "themes", id, "theme.yaml"), "utf8"))
}

function goldenWeasel(id) {
  return parse(readFileSync(join(repo, "weasel", `${id}.yaml`), "utf8")).patch
}

// 角色名 -> Rime 键名(与 scripts/themelib.py 的 rime_scheme 一致)
const KEYS = {
  text_color: "text",
  back_color: "surface",
  border_color: "border",
  hilited_text_color: "hl_text",
  hilited_back_color: "hl",
  candidate_text_color: "text",
  candidate_back_color: "surface",
  hilited_candidate_text_color: "hl_text",
  hilited_candidate_back_color: "hl",
  comment_text_color: "mute",
  hilited_comment_text_color: "hl_mute",
  label_color: "label",
}

void test("the rules file has every group the engine needs", () => {
  assert.equal(rules.version, 1)
  assert.deepEqual(Object.keys(rules.groups).sort(), ["density", "layout", "shadow", "shape", "text", "translucency"])
})

void test("all 100 catalog themes derive the same roles as the golden Weasel files", () => {
  assert.equal(themeIds.length, 100)
  for (const id of themeIds) {
    const t = loadTheme(id)
    const patch = goldenWeasel(id)
    for (const variant of ["light", "dark"]) {
      const roles = derive(t[variant], rules)
      const scheme = patch[`preset_color_schemes/pinshuo_${id.replace(/-/g, "_")}_${variant}`]
      assert.ok(scheme, `${id} ${variant} 的金样本缺少配色`)
      for (const [rimeKey, role] of Object.entries(KEYS)) {
        assert.equal(fromBgr(scheme[rimeKey]), roles[role], `${id} ${variant} ${rimeKey}`)
      }
    }
  }
})

void test("contrast ratios match scripts/themelib.py on the emitted colors", () => {
  const pairs = []
  for (const id of themeIds) {
    const patch = goldenWeasel(id)
    for (const variant of ["light", "dark"]) {
      const s = patch[`preset_color_schemes/pinshuo_${id.replace(/-/g, "_")}_${variant}`]
      pairs.push([fromBgr(s.text_color), fromBgr(s.back_color)])
      pairs.push([fromBgr(s.hilited_text_color), fromBgr(s.hilited_back_color)])
      pairs.push([fromBgr(s.comment_text_color), fromBgr(s.back_color)])
    }
  }
  const py = spawnSync(
    "python3",
    ["-c", "import sys,json; sys.path.insert(0,'scripts'); import themelib as L; pairs=json.load(sys.stdin); print(json.dumps([round(L.contrast_hex(a,b),2) for a,b in pairs]))"],
    { cwd: repo, input: JSON.stringify(pairs), encoding: "utf8" },
  )
  assert.equal(py.status, 0, py.stderr)
  const expected = JSON.parse(py.stdout)
  pairs.forEach(([a, b], i) => {
    assert.equal(Number(contrastHex(a, b).toFixed(2)), expected[i], `${a} on ${b}`)
  })
  assert.ok(expected.length === 600)
})
