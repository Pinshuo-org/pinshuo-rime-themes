"""主题的共用逻辑:读源、推导角色、渲染三个平台的产物和拼说主题文件、对比度。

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
PINSHUO = ROOT / "pinshuo"  # 拼说自己的主题文件(pinshuo 仓库决策 0073),放进拼说配置目录的 themes/
SITE_DATA = "site/src/data/themes.json"  # 展示站读的主题数据,由 generate.py 生成
RULES_PATH = ROOT / "shared" / "theme-rules.json"  # 共用规则:推导、阈值、预设、平台映射

HEX = re.compile(r"^#[0-9a-f]{6}$")
ID = re.compile(r"^[a-z][a-z0-9-]*$")
BASES = ("surface", "text", "accent")
VARIANTS = ("light", "dark")

PLATFORMS = ("weasel", "squirrel", "fcitx5")

# 拼说主题文件的规则,与 pinshuo 仓库 crates/pinshuo-config/src/themes.rs 一致:
# 文件名(不含 .json)就是 id,最长 32 个字符;name 最长 24 个字符;不能和内置主题或 system 重名。
PINSHUO_MAX_ID = 32
PINSHUO_MAX_NAME = 24
PINSHUO_RESERVED = ("system", "dai", "indigo", "amber", "rouge", "moss")
GROUPS = ("shape", "density", "text", "shadow", "translucency", "layout")
SUPPORT = ("supported", "unsupported", "unverified")
RULE_KEYS = ("version", "poles", "derive", "contrast", "fcitx5", "platforms", "groups", "evidence")


# ---------- 共用规则(shared/theme-rules.json) ----------

def validate_rules(d):
    """返回问题列表(空表示通过)。缺少预设组、平台名不认识、映射里的 support 不对都算问题。"""
    p = []
    if not isinstance(d, dict):
        return ["规则文件不是对象"]
    for k in RULE_KEYS:
        if k not in d:
            p.append(f"缺少 {k}")
    if p:
        return p
    for name in d["platforms"]:
        if name not in PLATFORMS:
            p.append(f"未知平台名 {name!r},只认 {', '.join(PLATFORMS)}")
    for name in PLATFORMS:
        if name not in d["platforms"]:
            p.append(f"平台 {name} 不在 platforms 里")
    for g in GROUPS:
        if g not in d["groups"]:
            p.append(f"缺少预设组 {g}")
    for g in d["groups"]:
        if g not in GROUPS:
            p.append(f"未知预设组 {g!r}")
    for g, grp in d["groups"].items():
        if not isinstance(grp, dict) or "options" not in grp or "default" not in grp:
            p.append(f"预设组 {g} 缺少 options 或 default")
            continue
        if grp["default"] not in grp["options"]:
            p.append(f"预设组 {g} 的 default {grp['default']!r} 不在 options 里")
        for o, opt in grp["options"].items():
            for pl in PLATFORMS:
                entry = opt.get(pl)
                if not isinstance(entry, dict):
                    p.append(f"{g}.{o} 缺少平台 {pl}")
                    continue
                sup = entry.get("support")
                if sup not in SUPPORT:
                    p.append(f"{g}.{o}.{pl} 的 support {sup!r} 不认识")
                elif sup != "supported" and entry.get("keys"):
                    p.append(f"{g}.{o}.{pl} 不是 supported,却写了 keys(未验证的键不能输出)")
    return p


def load_rules(path=RULES_PATH):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    problems = validate_rules(data)
    if problems:
        raise ValueError(f"{Path(path).name}: " + "; ".join(problems))
    return data


RULES = load_rules()
_D = RULES["derive"]
FCITX5_BASE = RULES["fcitx5"]["baseline"]
FCITX5_MARGINS = RULES["fcitx5"]["margins"]
FCITX5_FACTORS = RULES["fcitx5"]["factors"]
for _k, _path in FCITX5_FACTORS.items():
    assert _path.startswith("InputPanel/"), f"字号系数 {_k} 必须在 [InputPanel] 段"


# ---------- 颜色 ----------

def parse_hex(s):
    return tuple(float(int(s[i:i + 2], 16)) for i in (1, 3, 5))


WHITE = parse_hex(RULES["poles"]["white"])
BLACK = parse_hex(RULES["poles"]["black"])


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
    """把 fg 朝指定极点(WHITE 或 BLACK)推,直到对比度达到 target。步数来自共用规则。"""
    steps = _D["ensureSteps"]
    for step in range(steps + 1):
        c = mix(fg, pole, step / steps)
        if contrast(c, bg) >= target:
            return c
    return pole


def ensure(fg, bg, target):
    """把 fg 朝远离 bg 的方向推(深底朝白,浅底朝黑),直到对比度达到 target。"""
    return ensure_pole(fg, bg, target, WHITE if lum(bg) < _D["darkBelowLuminance"] else BLACK)


def derive_highlight(fg, accent):
    """以品牌 accent 为基准推导高亮底与高亮文字:尽量保持品牌原色,仅在无法满足对比度时做最小偏移。全部数值来自共用规则。"""
    h = _D["highlight"]
    steps = h["searchSteps"]
    best = None
    for pole in (WHITE, BLACK):
        opp = BLACK if pole == WHITE else WHITE
        for k in range(steps + 1):
            t = k / steps
            cand = mix(accent, opp, t)
            if contrast(pole, cand) >= h["minContrast"]:
                same_polarity = (pole == BLACK and lum(fg) < h["sameTextIfLuminanceBelowOnBlack"]) or (
                    pole == WHITE and lum(fg) > h["sameTextIfLuminanceAboveOnWhite"])
                ht = ensure_pole(fg if same_polarity else pole, cand, h["minContrast"], pole)
                if best is None or t < best[0]:
                    best = (t, cand, ht, pole)
                break
    _, hl, hl_text, hl_pole = best
    hl_mute = ensure_pole(mix(hl_text, hl, h["muteMix"]), hl, h["muteMinContrast"], hl_pole)
    return hl, hl_text, hl_mute


def derive(base):
    """三个基色 -> 全部角色(`#rrggbb`)。目标值写在共用规则里,比标准略高,因为取整成十六进制会让对比度掉零点几。"""
    surface = parse_hex(base["surface"])
    fg = parse_hex(base["text"])
    accent = parse_hex(base["accent"])
    dark = lum(surface) < _D["darkBelowLuminance"]
    text = ensure(fg, surface, _D["text"]["minContrast"])
    mute = ensure(mix(text, surface, _D["mute"]["mix"]), surface, _D["mute"]["minContrast"])
    hl, hl_text, hl_mute = derive_highlight(fg, accent)
    border = mix(surface, text, _D["border"]["mix"])
    label = ensure(accent, surface, _D["label"]["minContrast"])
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


def validate_style(style):
    """可选的 style: 段。只认共用规则里的预设名;数字、布尔值和未知名字都是错误,错误里写明是哪一项。"""
    p = []
    if style is None:
        return p
    if not isinstance(style, dict):
        return ["style 必须是映射"]
    for g, name in style.items():
        if g not in GROUPS:
            p.append(f"style 里的未知预设组 {g!r},只认 {', '.join(GROUPS)}")
        elif not isinstance(name, str):
            p.append(f"style.{g} 必须是预设名(字符串),不能是 {name!r};不接受自由数值")
        elif name not in RULES["groups"][g]["options"]:
            p.append(f"style.{g} 的预设名 {name!r} 不存在,可选: {', '.join(RULES['groups'][g]['options'])}")
    return p


def resolved_style(t):
    """每个预设组选中的选项名(没写的组取默认值)。"""
    chosen = t.get("style") or {}
    return {g: chosen.get(g, RULES["groups"][g]["default"]) for g in GROUPS}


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
    extra = set(t) - {"id", "name", "name_en", "author", "license", "style", *VARIANTS}
    if extra:
        p.append("多余的键: " + ", ".join(sorted(extra)))
    p += validate_style(t.get("style"))
    dark_below = _D["darkBelowLuminance"]
    if not p and (lum(parse_hex(t["dark"]["surface"])) >= dark_below or lum(parse_hex(t["light"]["surface"])) < dark_below):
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
    lines += style_lines(t, "squirrel" if squirrel else "weasel")
    return "\n".join(lines) + "\n"


def yaml_scalar(v):
    """预设映射里的值都来自封闭集合:布尔、整数或取值名,不需要引号。"""
    if isinstance(v, bool):
        return "true" if v else "false"
    return str(v)


def style_lines(t, platform):
    """选中预设里 platform 已验证支持的键,按预设组顺序输出为 patch 里的行。未验证或不支持的不输出。"""
    rs = resolved_style(t)
    lines = []
    for g in GROUPS:
        entry = RULES["groups"][g]["options"][rs[g]][platform]
        if entry["support"] != "supported":
            continue
        for k, v in entry["keys"].items():
            lines.append(f"  {k}: {yaml_scalar(v)}")
    return lines


def fcitx5_dirname(t, variant):
    return f"pinshuo-{t['id']}-{variant}"


def fcitx5_values(t):
    """基线边距加上选中预设里 fcitx5 已验证支持的键。返回 (边距值, 字号系数)。字号系数未设置时不输出。"""
    margins = dict(FCITX5_BASE)
    factors = {}
    rs = resolved_style(t)
    for g in GROUPS:
        entry = RULES["groups"][g]["options"][rs[g]]["fcitx5"]
        if entry["support"] != "supported":
            continue
        for k, v in entry["keys"].items():
            if k in FCITX5_FACTORS:
                factors[k] = v
            elif k in margins:
                margins[k] = v
            else:
                raise ValueError(f"fcitx5 映射里未知的键 {k}")
    return margins, factors


def render_fcitx5(t, variant):
    """fcitx5 经典界面的纯色主题(没有图片)。颜色是 #rrggbb。"""
    r = derive(t[variant])
    zh = "深色" if variant == "dark" else "浅色"
    en = "Dark" if variant == "dark" else "Light"
    margins, factors = fcitx5_values(t)

    def margin(key):
        n = margins[key]
        return f"[{FCITX5_MARGINS[key]}]\nLeft={n}\nRight={n}\nTop={n}\nBottom={n}\n"

    factor_lines = "".join(f"{FCITX5_FACTORS[k].split('/')[-1]}={v}\n" for k, v in factors.items())
    bw = margins["borderWidth"]
    parts = [
        f"[Metadata]\nName=拼说{t['name']}{zh} / Pinshuo {t['name_en']} {en}\nVersion=1\nAuthor={t['author']}\n"
        f"Description=拼说 Rime 主题 {t['name']}({zh})。由 scripts/generate.py 生成,不要直接改。\nScaleWithDPI=True\n",
        f"[InputPanel]\nNormalColor={r['text']}\nHighlightColor={r['hl_text']}\n{factor_lines}",
        f"[InputPanel/Background]\nColor={r['surface']}\nBorderColor={r['border']}\nBorderWidth={bw}\n",
        margin("inputBackgroundMargin"),
        f"[InputPanel/Highlight]\nColor={r['hl']}\n",
        margin("inputHighlightMargin"),
        margin("inputTextMargin"),
        margin("inputContentMargin"),
        f"[Menu/Background]\nColor={r['surface']}\nBorderColor={r['border']}\nBorderWidth={bw}\n",
        margin("menuBackgroundMargin"),
        margin("menuContentMargin"),
        f"[Menu/Highlight]\nColor={r['hl']}\n",
        margin("menuHighlightMargin"),
        f"[Menu/Separator]\nColor={r['border']}\n",
        margin("menuTextMargin"),
    ]
    return "\n".join(parts)


def render_pinshuo(t):
    """拼说的主题文件(JSON)。只写源里的三个基色,其余角色由拼说按同一套规则推出,所以不写推导后的颜色。
    JSON 不能带注释,所以没有"由脚本生成"的头;格式与拼说内置主题文件相同(每个变体一行)。"""
    def variant(v):
        return "{ " + ", ".join(f'"{b}": "{t[v][b]}"' for b in BASES) + " }"
    return (
        "{\n"
        f'  "name": {json.dumps(t["name"], ensure_ascii=False)},\n'
        f'  "dark": {variant("dark")},\n'
        f'  "light": {variant("light")}\n'
        "}\n"
    )


def pinshuo_problems(t):
    """拼说装得上这套主题吗?返回问题列表(空表示能装)。"""
    p = []
    if len(t["id"]) > PINSHUO_MAX_ID:
        p.append(f"id 超过 {PINSHUO_MAX_ID} 个字符,拼说会跳过这个主题文件")
    if t["id"] in PINSHUO_RESERVED:
        p.append(f"id {t['id']} 与拼说的内置主题或 system 重名,拼说会跳过这个主题文件")
    if len(t["name"].strip()) > PINSHUO_MAX_NAME:
        p.append(f"name 超过 {PINSHUO_MAX_NAME} 个字符,拼说会跳过这个主题文件")
    return p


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
        # 源里的三个基色:浏览器编辑器从这里读起点,不从推导出的角色反推。
        item["base"] = {v: {k: t[v][k] for k in ("surface", "text", "accent")} for v in VARIANTS}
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
            "pinshuo": f"pinshuo/{t['id']}.json",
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
        out[f"pinshuo/{t['id']}.json"] = render_pinshuo(t)
    out[SITE_DATA] = render_site_data(themes)
    return out


def existing_outputs():
    """磁盘上现有的生成产物(相对路径集合)。"""
    found = set()
    for d in (WEASEL, SQUIRREL):
        if d.is_dir():
            found |= {str(p.relative_to(ROOT)) for p in d.rglob("*") if p.is_file()}
    for d in (FCITX5, PINSHUO):
        if d.is_dir():
            found |= {str(p.relative_to(ROOT)) for p in d.rglob("*") if p.is_file()}
    if (ROOT / SITE_DATA).is_file():
        found.add(SITE_DATA)
    return found
