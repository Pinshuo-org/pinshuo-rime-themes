"""主题的共用逻辑:读源、推导角色、渲染三个平台的产物、对比度。

只用标准库加 PyYAML(`pip install pyyaml`)。推导规则与拼说候选卡片(pinshuo 仓库
`frontends/ui/src/theme.rs` 的 `build`)一致:文字对表面至少 7,次要文字和强调色文字至少 4.5。
"""

import json
import math
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
THEMES = ROOT / "themes"
WEASEL = ROOT / "weasel"
SQUIRREL = ROOT / "squirrel"
FCITX5 = ROOT / "fcitx5"
SITE_DATA = "site/src/data/themes.json"  # 展示站读的主题数据,由 generate.py 生成

HEX = re.compile(r"^#[0-9a-f]{6}$")
ID = re.compile(r"^[a-z][a-z0-9-]*$")
BASES = ("surface", "text", "accent")
VARIANTS = ("light", "dark")

WHITE = (255.0, 255.0, 255.0)
BLACK = (0.0, 0.0, 0.0)


# ---------- 颜色 ----------

def parse_hex(s):
    return tuple(float(int(s[i:i + 2], 16)) for i in (1, 3, 5))


def to_hex(c):
    # 四舍五入,.5 向远离零的方向(与 Rust 的 f64::round 一致,不用 Python 的银行家舍入)。
    q = lambda v: max(0, min(255, math.floor(v + 0.5)))
    return "#{:02x}{:02x}{:02x}".format(q(c[0]), q(c[1]), q(c[2]))


def to_bgr(h):
    """`#rrggbb` -> Rime 的 `0xBBGGRR`。"""
    r, g, b = h[1:3], h[3:5], h[5:7]
    return "0x" + b + g + r


def from_bgr(s):
    """`0xBBGGRR` -> `#rrggbb`。"""
    s = s.lower()
    assert re.fullmatch(r"0x[0-9a-f]{6}", s), s
    return "#" + s[6:8] + s[4:6] + s[2:4]


def lin(v):
    v /= 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def lum(c):
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])


def contrast(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def contrast_hex(a, b):
    return contrast(parse_hex(a), parse_hex(b))


def mix(a, b, t):
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))


def ensure_pole(fg, bg, target, pole):
    """把 fg 朝指定极点(WHITE 或 BLACK)推,直到对比度达到 target。"""
    for step in range(21):
        c = mix(fg, pole, step / 20)
        if contrast(c, bg) >= target:
            return c
    return pole


def ensure(fg, bg, target):
    """把 fg 朝远离 bg 的方向推(深底朝白,浅底朝黑),直到对比度达到 target。"""
    return ensure_pole(fg, bg, target, WHITE if lum(bg) < 0.4 else BLACK)


def derive_highlight(fg, accent):
    """以品牌 accent 为基准推导高亮底与高亮文字:尽量保持品牌原色,仅在无法满足 7.1 对比度时做最小偏移。"""
    best = None
    for pole in (WHITE, BLACK):
        opp = BLACK if pole == WHITE else WHITE
        for k in range(101):
            t = k / 100
            cand = mix(accent, opp, t)
            if contrast(pole, cand) >= 7.15:
                same_polarity = (pole == BLACK and lum(fg) < 0.2) or (pole == WHITE and lum(fg) > 0.5)
                ht = ensure_pole(fg if same_polarity else pole, cand, 7.15, pole)
                if best is None or t < best[0]:
                    best = (t, cand, ht, pole)
                break
    _, hl, hl_text, hl_pole = best
    hl_mute = ensure_pole(mix(hl_text, hl, 0.28), hl, 4.65, hl_pole)
    return hl, hl_text, hl_mute


def derive(base):
    """三个基色 -> 全部角色(`#rrggbb`)。目标值比标准略高,因为取整成十六进制会让对比度掉零点几。"""
    surface = parse_hex(base["surface"])
    fg = parse_hex(base["text"])
    accent = parse_hex(base["accent"])
    dark = lum(surface) < 0.4
    text = ensure(fg, surface, 7.1)
    mute = ensure(mix(text, surface, 0.45), surface, 4.6)
    hl, hl_text, hl_mute = derive_highlight(fg, accent)
    border = mix(surface, text, 0.18)
    label = ensure(accent, surface, 4.6)
    return {
        "dark": dark,
        "surface": to_hex(surface),
        "text": to_hex(text),
        "mute": to_hex(mute),
        "accent": to_hex(accent),
        "label": to_hex(label),
        "hl": to_hex(hl),
        "hl_text": to_hex(hl_text),
        "hl_mute": to_hex(hl_mute),
        "border": to_hex(border),
    }


# ---------- 源 ----------

def load_sources():
    """读 themes/*/theme.yaml,返回按 id 排序的列表。格式不对时抛 ValueError(消息说明哪一项)。"""
    out = []
    for path in sorted(THEMES.glob("*/theme.yaml")):
        t = yaml.safe_load(path.read_text(encoding="utf-8"))
        problems = validate_source(t, path.parent.name)
        if problems:
            raise ValueError(f"{path.relative_to(ROOT)}: " + "; ".join(problems))
        out.append(t)
    return out


def validate_source(t, dirname):
    p = []
    if not isinstance(t, dict):
        return ["不是映射"]
    for k in ("id", "name", "name_en", "author", "license"):
        if not isinstance(t.get(k), str) or not t[k].strip():
            p.append(f"缺少 {k}")
    if isinstance(t.get("id"), str):
        if not ID.match(t["id"]):
            p.append("id 只能是小写英文、数字和连字符,且以字母开头")
        if t["id"] != dirname:
            p.append(f"id {t['id']} 与目录名 {dirname} 不一致")
    for v in VARIANTS:
        block = t.get(v)
        if not isinstance(block, dict):
            p.append(f"缺少 {v}")
            continue
        for b in BASES:
            val = block.get(b)
            if not isinstance(val, str) or not HEX.match(val):
                p.append(f"{v}.{b} 必须是小写 #rrggbb,现在是 {val!r}")
    extra = set(t) - {"id", "name", "name_en", "author", "license", *VARIANTS}
    if extra:
        p.append("多余的键: " + ", ".join(sorted(extra)))
    if not p and (lum(parse_hex(t["dark"]["surface"])) >= 0.4 or lum(parse_hex(t["light"]["surface"])) < 0.4):
        p.append("dark 的底色必须是深色,light 的必须是浅色")
    return p


# ---------- 渲染 ----------

HEADER = "# 由 scripts/generate.py 从 themes/{id}/theme.yaml 生成,不要直接改。\n"


def scheme_id(t, variant):
    return f"pinshuo_{t['id'].replace('-', '_')}_{variant}"


def scheme_name(t, variant):
    zh = "深色" if variant == "dark" else "浅色"
    en = "Dark" if variant == "dark" else "Light"
    return f"拼说{t['name']}{zh} / Pinshuo {t['name_en']} {en}"


def rime_scheme(t, variant, squirrel):
    r = derive(t[variant])
    c = {
        "name": scheme_name(t, variant),
        "author": t["author"],
        "text_color": r["text"],
        "back_color": r["surface"],
        "border_color": r["border"],
        "hilited_text_color": r["hl_text"],
        "hilited_back_color": r["hl"],
        "candidate_text_color": r["text"],
        "candidate_back_color": r["surface"],
        "hilited_candidate_text_color": r["hl_text"],
        "hilited_candidate_back_color": r["hl"],
        "comment_text_color": r["mute"],
        "hilited_comment_text_color": r["hl_mute"],
        "label_color": r["label"],
    }
    if squirrel:
        c["hilited_candidate_label_color"] = r["hl_text"]
    return c


def render_rime(t, squirrel):
    """小狼毫或鼠须管的补丁文件:两个配色(浅、深)加选择项。颜色是 0xBBGGRR。"""
    target = "squirrel.custom.yaml" if squirrel else "weasel.custom.yaml"
    lines = [HEADER.format(id=t["id"]).rstrip("\n")]
    lines.append(f"# 用法:把 patch 下面的内容并进你的 {target}(已有 patch: 就合并,不要写两个),然后重新部署。")
    lines.append("# 颜色是 BGR 顺序 0xBBGGRR,和常见的 RGB 十六进制相反;换算由生成脚本做,不要手写。")
    lines.append("patch:")
    for v in VARIANTS:
        lines.append(f'  "preset_color_schemes/{scheme_id(t, v)}":')
        for k, val in rime_scheme(t, v, squirrel).items():
            if k in ("name", "author"):
                lines.append(f"    {k}: {json.dumps(val, ensure_ascii=False)}")
            else:
                lines.append(f"    {k}: {to_bgr(val)}")
    if squirrel:
        lines.append(f"  style/color_scheme: {scheme_id(t, 'light')}")
        lines.append(f"  style/color_scheme_dark: {scheme_id(t, 'dark')}")
    else:
        lines.append(f"  style/color_scheme: {scheme_id(t, 'light')}  # 想用深色,改成 {scheme_id(t, 'dark')}")
    return "\n".join(lines) + "\n"


def fcitx5_dirname(t, variant):
    return f"pinshuo-{t['id']}-{variant}"


def render_fcitx5(t, variant):
    """fcitx5 经典界面的纯色主题(没有图片)。颜色是 #rrggbb。"""
    r = derive(t[variant])
    zh = "深色" if variant == "dark" else "浅色"
    en = "Dark" if variant == "dark" else "Light"

    def margin(section, n):
        return f"[{section}]\nLeft={n}\nRight={n}\nTop={n}\nBottom={n}\n"

    parts = [
        f"[Metadata]\nName=拼说{t['name']}{zh} / Pinshuo {t['name_en']} {en}\nVersion=1\nAuthor={t['author']}\n"
        f"Description=拼说 Rime 主题 {t['name']}({zh})。由 scripts/generate.py 生成,不要直接改。\nScaleWithDPI=True\n",
        f"[InputPanel]\nNormalColor={r['text']}\nHighlightColor={r['hl_text']}\n",
        f"[InputPanel/Background]\nColor={r['surface']}\nBorderColor={r['border']}\nBorderWidth=1\n",
        margin("InputPanel/Background/Margin", 1),
        f"[InputPanel/Highlight]\nColor={r['hl']}\n",
        margin("InputPanel/Highlight/Margin", 6),
        margin("InputPanel/TextMargin", 6),
        margin("InputPanel/ContentMargin", 2),
        f"[Menu/Background]\nColor={r['surface']}\nBorderColor={r['border']}\nBorderWidth=1\n",
        margin("Menu/Background/Margin", 1),
        margin("Menu/ContentMargin", 2),
        f"[Menu/Highlight]\nColor={r['hl']}\n",
        margin("Menu/Highlight/Margin", 6),
        f"[Menu/Separator]\nColor={r['border']}\n",
        margin("Menu/TextMargin", 6),
    ]
    return "\n".join(parts)


# 展示站按"色相家族"筛选主题。家族由浅色强调色的色相(HSL)决定,边界写在这里,站点只读结果。
HUE_FAMILIES = (
    ("red", 345, 15),
    ("orange", 15, 45),
    ("yellow", 45, 70),
    ("green", 70, 165),
    ("teal", 165, 195),
    ("blue", 195, 255),
    ("purple", 255, 315),
    ("pink", 315, 345),
)


def hue_of(hex_color):
    """`#rrggbb` -> (HSL 色相 0..359 的整数, 饱和度 0..1)。"""
    r, g, b = (v / 255.0 for v in parse_hex(hex_color))
    hi, lo = max(r, g, b), min(r, g, b)
    d = hi - lo
    light = (hi + lo) / 2
    sat = 0.0 if d == 0 else d / (1 - abs(2 * light - 1))
    if d == 0:
        return 0, 0.0
    if hi == r:
        h = ((g - b) / d) % 6
    elif hi == g:
        h = (b - r) / d + 2
    else:
        h = (r - g) / d + 4
    return int(round(h * 60)) % 360, sat


def hue_family(hex_color):
    """强调色所属的色相家族;饱和度很低的归为 neutral。"""
    deg, sat = hue_of(hex_color)
    if sat < 0.18:
        return "neutral"
    for name, lo, hi in HUE_FAMILIES:
        if lo > hi:  # 跨 0 度
            if deg >= lo or deg < hi:
                return name
        elif lo <= deg < hi:
            return name
    return "neutral"


def render_site_data(themes):
    """展示站用的主题数据(JSON)。颜色角色取自 derive,所以站上显示的色板和写进产物的颜色同源。"""
    items = []
    for t in themes:
        item = {"id": t["id"], "name": t["name"], "nameEn": t["name_en"], "author": t["author"], "license": t["license"]}
        for v in VARIANTS:
            r = derive(t[v])
            camel = {"hl_text": "hlText", "hl_mute": "hlMute"}
            roles = {camel.get(k, k): val for k, val in r.items() if k != "dark"}
            roles["textContrast"] = round(contrast_hex(r["text"], r["surface"]), 1)
            roles["highlightContrast"] = round(contrast_hex(r["hl_text"], r["hl"]), 1)
            item[v] = roles
        deg, _ = hue_of(item["light"]["accent"])
        item["hue"] = hue_family(item["light"]["accent"])
        item["hueDeg"] = deg
        item["files"] = {
            "weasel": f"weasel/{t['id']}.yaml",
            "squirrel": f"squirrel/{t['id']}.yaml",
            "fcitx5": {v: f"fcitx5/{fcitx5_dirname(t, v)}" for v in VARIANTS},
        }
        items.append(item)
    doc = {"generatedBy": "scripts/generate.py", "themes": items}
    return json.dumps(doc, ensure_ascii=False, indent=2) + "\n"


def render_all(themes):
    """返回 {相对路径: 内容}。这就是仓库里生成产物应有的全部内容。"""
    out = {}
    for t in themes:
        out[f"weasel/{t['id']}.yaml"] = render_rime(t, squirrel=False)
        out[f"squirrel/{t['id']}.yaml"] = render_rime(t, squirrel=True)
        for v in VARIANTS:
            out[f"fcitx5/{fcitx5_dirname(t, v)}/theme.conf"] = render_fcitx5(t, v)
    out[SITE_DATA] = render_site_data(themes)
    return out


def existing_outputs():
    """磁盘上现有的生成产物(相对路径集合)。"""
    found = set()
    for d in (WEASEL, SQUIRREL):
        if d.is_dir():
            found |= {str(p.relative_to(ROOT)) for p in d.rglob("*") if p.is_file()}
    if FCITX5.is_dir():
        found |= {str(p.relative_to(ROOT)) for p in FCITX5.rglob("*") if p.is_file()}
    if (ROOT / SITE_DATA).is_file():
        found.add(SITE_DATA)
    return found
