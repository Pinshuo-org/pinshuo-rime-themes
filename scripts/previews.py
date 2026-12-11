#!/usr/bin/env python3
"""从 themes/*/theme.yaml 画每个主题浅、深两张候选窗预览图(SVG)。

用法:python3 scripts/previews.py [输出目录]
默认写到 site/.previews/svg/<id>-<light|dark>.svg(该目录不进版本库)。
颜色全部来自 themelib.derive,和写进产物的颜色同源;画的是候选窗的样子,不是真实输入法的截图。
SVG 再由 site/scripts/encode-previews.mjs 编成 AVIF,由 site/scripts/upload-previews.mjs 传到 R2。
"""

import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import themelib as L

WIDTH = 640
HEIGHT = 192
FONT = "'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"

# 预览图用的示例输入:拼音 pin shuo,候选与注释。不放任何用户输入内容。
PREEDIT = "pin shuo"
CANDIDATES = [
    ("拼说", "pīn shuō"),
    ("品说", ""),
    ("拼", ""),
    ("品", ""),
    ("频", ""),
]


def stage_color(r):
    """窗口外的"桌面"底色:深色主题往黑推,浅色主题往灰推,让窗口的边和阴影看得出来。"""
    base = L.parse_hex(r["surface"])
    if r["dark"]:
        return L.to_hex(L.mix(base, L.BLACK, 0.55))
    return L.to_hex(L.mix(base, (128.0, 128.0, 128.0), 0.18))


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def render_svg(t, variant):
    r = L.derive(t[variant])
    stage = stage_color(r)
    win_x, win_y, win_w, win_h = 30, 28, WIDTH - 60, 122
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}" font-family="{FONT}">',
        f'<title>{esc(t["name"])} / {esc(t["name_en"])} ({variant})</title>',
        f'<rect width="{WIDTH}" height="{HEIGHT}" fill="{stage}"/>',
        # 阴影:一层偏移的半透明矩形,不用滤镜,编码结果在各环境一致
        f'<rect x="{win_x}" y="{win_y + 6}" width="{win_w}" height="{win_h}" rx="12" fill="#000000" fill-opacity="0.18"/>',
        f'<rect x="{win_x}" y="{win_y}" width="{win_w}" height="{win_h}" rx="12" fill="{r["surface"]}" stroke="{r["border"]}" stroke-width="1"/>',
        # 预编辑行
        f'<text x="{win_x + 20}" y="{win_y + 34}" font-size="18" fill="{r["text"]}">{esc(PREEDIT)}</text>',
    ]
    # 候选行:第一项高亮。宽度按字数估算,序号、候选、注释依次排开。
    y_row = win_y + 56
    row_h = 44
    x = win_x + 14
    for i, (text, comment) in enumerate(CANDIDATES):
        w = 12 + 22 + len(text) * 22 + (len(comment) * 8 + 10 if comment else 0) + 10
        hot = i == 0
        if hot:
            parts.append(f'<rect x="{x}" y="{y_row}" width="{w}" height="{row_h}" rx="8" fill="{r["hl"]}"/>')
        label_color = r["hl_text"] if hot else r["label"]
        text_color = r["hl_text"] if hot else r["text"]
        mute_color = r["hl_mute"] if hot else r["mute"]
        baseline = y_row + 29
        parts.append(f'<text x="{x + 10}" y="{baseline}" font-size="15" fill="{label_color}">{i + 1}</text>')
        parts.append(f'<text x="{x + 28}" y="{baseline}" font-size="22" fill="{text_color}">{esc(text)}</text>')
        if comment:
            cx = x + 28 + len(text) * 22 + 8
            parts.append(f'<text x="{cx}" y="{baseline}" font-size="14" fill="{mute_color}">{esc(comment)}</text>')
        x += w + 4
    parts.append(
        f'<text x="{win_x + win_w - 20}" y="{win_y + 34}" font-size="13" text-anchor="end" fill="{r["mute"]}">{esc(t["name"])} · {esc(t["name_en"])}</text>'
    )
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def render_all_previews(themes):
    """{文件名: SVG 文本},文件名是 `<id>-<light|dark>.svg`。"""
    return {f"{t['id']}-{v}.svg": render_svg(t, v) for t in themes for v in L.VARIANTS}


def main(argv):
    out = Path(argv[1]) if len(argv) > 1 else L.ROOT / "site" / ".previews" / "svg"
    try:
        themes = L.load_sources()
    except ValueError as e:
        print(f"源有问题:{e}", file=sys.stderr)
        return 1
    files = render_all_previews(themes)
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.svg"):
        if old.name not in files:
            old.unlink()
    for name, text in sorted(files.items()):
        ET.fromstring(text)  # 画出来的必须是合法 XML
        (out / name).write_text(text, encoding="utf-8")
    print(f"{len(files)} 张 SVG 写到 {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
