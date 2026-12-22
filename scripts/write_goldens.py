#!/usr/bin/env python3
"""写出金样本(golden):tests/golden/ 下的产物,用来确认 generate.py 的输出没有悄悄变化。

覆盖:
- 每个预设组的每个选项各一套(基准主题,其余取默认);
- 一套把所有预设组都改掉的组合;
- 两个边缘颜色(几乎纯黑的深色底、几乎纯白的浅色底,强调色对比度不够)。
100 套主题的默认输出就是仓库里已经提交的 weasel/、squirrel/、fcitx5/、pinshuo/,由 tests/test_golden.py 直接比对。

用法:python3 scripts/write_goldens.py
同一份源重复运行,输出逐字节相同。金样本只能由本脚本生成,不要手改。
"""

import copy
import sys

import yaml

import themelib as L

GOLDEN = L.ROOT / "tests" / "golden"
BASE_ID = "wechat"  # 基准主题;不存在时取排序后的第一套
EDGE = {
    "edge-near-black": {
        "dark": {"surface": "#050505", "text": "#f0f0f0", "accent": "#ff3300"},
        "light": {"surface": "#fffffe", "text": "#000001", "accent": "#ffee00"},
    },
    "edge-near-white": {
        "dark": {"surface": "#0a0a0c", "text": "#ffffff", "accent": "#00ffff"},
        "light": {"surface": "#fffffe", "text": "#101010", "accent": "#ffff00"},
    },
}
COMBINED = {"shape": "soft", "density": "compact", "text": "large", "shadow": "soft",
            "translucency": "translucent", "layout": "stacked"}


def _outputs(theme, prefix):
    """一套主题的源(input.yaml,TypeScript 测试读它)、四类产物(两个 fcitx5 目录)和拼说主题文件,路径加上 prefix。"""
    out = {}
    out[f"{prefix}/input.yaml"] = yaml.safe_dump(theme, allow_unicode=True, sort_keys=False)
    out[f"{prefix}/weasel.yaml"] = L.render_rime(theme, squirrel=False)
    out[f"{prefix}/squirrel.yaml"] = L.render_rime(theme, squirrel=True)
    for v in L.VARIANTS:
        out[f"{prefix}/fcitx5-{v}/theme.conf"] = L.render_fcitx5(theme, v)
    out[f"{prefix}/pinshuo.json"] = L.render_pinshuo(theme)
    return out


def build():
    """返回 {tests/golden 下的相对路径: 内容}。只用 themelib 的渲染函数,与 generate.py 同一条路径。"""
    catalog = L.load_sources()
    base = next((t for t in catalog if t["id"] == BASE_ID), catalog[0] if catalog else None)
    if base is None:
        raise SystemExit("themes/ 里没有主题,无法写金样本")
    files = {}
    for g in L.GROUPS:
        for o in L.RULES["groups"][g]["options"]:
            t = copy.deepcopy(base)
            t["style"] = {g: o}
            files.update(_outputs(t, f"presets/{g}-{o}"))
    t = copy.deepcopy(base)
    t["style"] = dict(COMBINED)
    files.update(_outputs(t, "presets/combined"))
    for name, colors in EDGE.items():
        t = {"id": name, "name": name, "name_en": name, "author": "golden", "license": "MIT", **colors}
        files.update(_outputs(t, f"edge/{name}"))
    return files


def main():
    files = build()
    GOLDEN.mkdir(parents=True, exist_ok=True)
    existing = {str(p.relative_to(GOLDEN)) for p in GOLDEN.rglob("*") if p.is_file()}
    for rel in sorted(existing - set(files)):
        (GOLDEN / rel).unlink()
        print(f"删除 {rel}")
    for rel, text in sorted(files.items()):
        path = GOLDEN / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists() or path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8")
            print(f"写入 {rel}")
    print(f"{len(files)} 个金样本文件")
    return 0


if __name__ == "__main__":
    sys.exit(main())
