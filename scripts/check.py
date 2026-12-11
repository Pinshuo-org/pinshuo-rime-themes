#!/usr/bin/env python3
"""检查主题源和生成产物。有问题时退出码为 1。

1. 每个源的格式(id 与目录一致,颜色是小写 #rrggbb,深色底是深的、浅色底是浅的)。
2. 产物与重新生成的结果逐字一致,没有多余的文件(防止有人直接改了产物)。
3. 对比度:从产物里读出实际写进去的颜色再量,不是量推导前的数。
   文字对底色至少 7,次要文字和标签对底色至少 4.5,高亮文字对高亮底至少 7,高亮注释对高亮底至少 4.5。
4. 产物自身的格式:Rime 的 yaml 能解析、颜色是 0xBBGGRR、选择项指向存在的配色;fcitx5 的 theme.conf 有必需的分组。
5. 预览图:每个主题浅、深各画出一张合法的 SVG(scripts/previews.py);展示站的数据 site/src/data/themes.json 与源一致(属于第 2 项)。

用法:python3 scripts/check.py
"""

import configparser
import sys
import xml.etree.ElementTree as ET

import yaml

import previews as P
import themelib as L

TEXT = 7.0
SOFT = 4.5


def check_contrast(problems, where, pairs):
    for label, fg, bg, need in pairs:
        got = L.contrast_hex(fg, bg)
        if got < need:
            problems.append(f"{where}: {label} 对比度 {got:.2f},要求至少 {need}({fg} 在 {bg} 上)")


def check_rime(problems, rel, text, themes_by_id, squirrel):
    where = rel
    try:
        doc = yaml.safe_load(text)
    except yaml.YAMLError as e:
        problems.append(f"{where}: yaml 解析失败: {e}")
        return
    patch = (doc or {}).get("patch")
    if not isinstance(patch, dict):
        problems.append(f"{where}: 缺少 patch")
        return
    schemes = {k.split("/", 1)[1]: v for k, v in patch.items() if k.startswith("preset_color_schemes/")}
    if len(schemes) != 2:
        problems.append(f"{where}: 应该有浅、深两个配色,实际 {len(schemes)} 个")
    for name, s in schemes.items():
        bgr = {k: v for k, v in s.items() if k not in ("name", "author")}
        for k, v in bgr.items():
            # PyYAML 会把 0x... 读成整数,所以回头用文本核对格式
            if not isinstance(v, int):
                problems.append(f"{where}: {name}.{k} 不是 0x 十六进制数")
        for line in text.splitlines():
            line = line.strip()
            if line.split(":", 1)[0] in bgr and line.split(":", 1)[1].strip().startswith("0x"):
                val = line.split(":", 1)[1].strip()
                if len(val) != 8:
                    problems.append(f"{where}: {line} 不是 6 位 0xBBGGRR")
        col = {k: L.from_bgr(f"0x{v:06x}") for k, v in bgr.items() if isinstance(v, int)}
        check_contrast(problems, f"{where} {name}", [
            ("候选文字/候选底", col["candidate_text_color"], col["candidate_back_color"], TEXT),
            ("预编辑文字/窗口底", col["text_color"], col["back_color"], TEXT),
            ("高亮候选文字/高亮底", col["hilited_candidate_text_color"], col["hilited_candidate_back_color"], TEXT),
            ("高亮预编辑文字/高亮底", col["hilited_text_color"], col["hilited_back_color"], TEXT),
            ("注释/窗口底", col["comment_text_color"], col["back_color"], SOFT),
            ("高亮注释/高亮底", col["hilited_comment_text_color"], col["hilited_candidate_back_color"], SOFT),
            ("序号标签/窗口底", col["label_color"], col["back_color"], SOFT),
        ])
    for key in ("style/color_scheme",) + (("style/color_scheme_dark",) if squirrel else ()):
        target = patch.get(key)
        if target not in schemes:
            problems.append(f"{where}: {key} 指向 {target!r},没有这个配色")


def check_fcitx5(problems, rel, text):
    where = rel
    cp = configparser.ConfigParser(interpolation=None, strict=True)
    cp.optionxform = str  # fcitx5 的键区分大小写
    try:
        cp.read_string(text)
    except configparser.Error as e:
        problems.append(f"{where}: 解析失败: {e}")
        return
    need = [
        ("Metadata", "Name"), ("Metadata", "Version"), ("Metadata", "Author"),
        ("InputPanel", "NormalColor"), ("InputPanel", "HighlightColor"),
        ("InputPanel/Background", "Color"), ("InputPanel/Highlight", "Color"),
        ("Menu/Background", "Color"), ("Menu/Highlight", "Color"),
    ]
    for sec, key in need:
        if not cp.has_option(sec, key):
            problems.append(f"{where}: 缺少 [{sec}] {key}")
            return
    for sec, key in need[3:]:
        if not L.HEX.match(cp.get(sec, key)):
            problems.append(f"{where}: [{sec}] {key} 不是小写 #rrggbb")
            return
    check_contrast(problems, where, [
        ("候选文字/面板底", cp.get("InputPanel", "NormalColor"), cp.get("InputPanel/Background", "Color"), TEXT),
        ("高亮文字/高亮底", cp.get("InputPanel", "HighlightColor"), cp.get("InputPanel/Highlight", "Color"), TEXT),
    ])


def main():
    problems = []
    try:
        themes = L.load_sources()
    except ValueError as e:
        print(f"源有问题:{e}", file=sys.stderr)
        return 1
    if not themes:
        print("themes/ 里没有主题", file=sys.stderr)
        return 1
    ids = [t["id"] for t in themes]
    if len(set(ids)) != len(ids):
        problems.append("主题 id 重复")
    by_id = {t["id"]: t for t in themes}

    expected = L.render_all(themes)
    on_disk = L.existing_outputs()
    for rel in sorted(on_disk - set(expected)):
        problems.append(f"{rel}: 多余,源里没有对应的主题(运行 scripts/generate.py)")
    for rel, text in sorted(expected.items()):
        path = L.ROOT / rel
        if not path.exists():
            problems.append(f"{rel}: 缺失(运行 scripts/generate.py)")
            continue
        actual = path.read_text(encoding="utf-8")
        if actual != text:
            problems.append(f"{rel}: 与源重新生成的结果不一致,可能被直接改过(运行 scripts/generate.py)")
        # 格式和对比度按磁盘上的实际内容量,不按重新生成的内容
        if rel.startswith("weasel/"):
            check_rime(problems, rel, actual, by_id, squirrel=False)
        elif rel.startswith("squirrel/"):
            check_rime(problems, rel, actual, by_id, squirrel=True)
        elif rel.startswith("fcitx5/"):
            check_fcitx5(problems, rel, actual)

    for name, svg in sorted(P.render_all_previews(themes).items()):
        try:
            ET.fromstring(svg)
        except ET.ParseError as e:
            problems.append(f"预览图 {name}: 不是合法的 SVG: {e}")
    expected_previews = {f"{t['id']}-{v}.svg" for t in themes for v in L.VARIANTS}
    if set(P.render_all_previews(themes)) != expected_previews:
        problems.append("预览图的文件名与主题不对应")

    if problems:
        for p in problems:
            print("问题:" + p, file=sys.stderr)
        print(f"{len(problems)} 个问题", file=sys.stderr)
        return 1
    print(f"通过:{len(themes)} 个主题,{len(expected)} 个产物")
    return 0


if __name__ == "__main__":
    sys.exit(main())
