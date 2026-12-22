// 任务 3.3:浏览器导出的四个文件和拼说主题文件与 generate.py 的产物逐字节相等。
// 覆盖:100 套目录主题(默认样式)、每个预设组的每个选项、组合预设、两个边缘颜色(金样本 tests/golden)。
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"

import { parse } from "yaml"

import { exportAll } from "../../src/lib/theme-engine/export.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "../../../")
const rules = JSON.parse(readFileSync(join(repo, "shared/theme-rules.json"), "utf8"))
const read = (p) => readFileSync(p, "utf8")

test("the browser exports equal the committed generate.py output for all 100 catalog themes", () => {
  const ids = readdirSync(join(repo, "themes")).sort()
  assert.equal(ids.length, 100)
  for (const id of ids) {
    const t = parse(read(join(repo, "themes", id, "theme.yaml")))
    const files = exportAll(t, rules)
    for (const [rel, text] of Object.entries(files)) {
      assert.equal(text, read(join(repo, rel)), `${rel} 与 generate.py 的产物不一致`)
    }
  }
})

function goldenCases() {
  const out = []
  for (const group of ["presets", "edge"]) {
    const dir = join(repo, "tests/golden", group)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir).sort()) {
      const caseDir = join(dir, name)
      if (statSync(caseDir).isDirectory() && existsSync(join(caseDir, "input.yaml"))) out.push([`${group}/${name}`, caseDir])
    }
  }
  return out
}

test("every preset option, the combined preset and the edge colours match the golden files", () => {
  const cases = goldenCases()
  // 6 组共 18 个选项 + 1 个组合 + 2 个边缘颜色
  assert.equal(cases.length, 21)
  for (const [name, dir] of cases) {
    const t = parse(read(join(dir, "input.yaml")))
    const files = exportAll(t, rules)
    const expected = {
      [`weasel/${t.id}.yaml`]: "weasel.yaml",
      [`squirrel/${t.id}.yaml`]: "squirrel.yaml",
      [`fcitx5/pinshuo-${t.id}-light/theme.conf`]: "fcitx5-light/theme.conf",
      [`fcitx5/pinshuo-${t.id}-dark/theme.conf`]: "fcitx5-dark/theme.conf",
      [`pinshuo/${t.id}.json`]: "pinshuo.json",
    }
    for (const [exportedPath, goldenRel] of Object.entries(expected)) {
      assert.equal(files[exportedPath], read(join(dir, goldenRel)), `${name} ${goldenRel}`)
    }
  }
})

test("a preset that is not supported on a platform is absent from that platform's file", () => {
  const t = parse(read(join(repo, "themes/wechat/theme.yaml")))
  t.style = { layout: "stacked", translucency: "translucent" }
  const files = exportAll(t, rules)
  assert.ok(files[`squirrel/${t.id}.yaml`].includes("  style/candidate_list_layout: stacked"))
  assert.ok(!files[`weasel/${t.id}.yaml`].includes("stacked"))
  assert.deepEqual(JSON.parse(files[`pinshuo/${t.id}.json`]), { name: t.name, dark: t.dark, light: t.light }, "拼说主题文件只有名字和基色,不带样式预设")
  for (const path of Object.keys(files).filter((p) => p.startsWith("fcitx5/"))) {
    assert.ok(!/font|corner|image/i.test(files[path]), `${path} 不应含字体、圆角或图片`)
  }
})
