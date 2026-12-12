"""style: 段的校验与映射输出(任务 2.3、2.4、2.5)。只用标准库 unittest。

运行:python3 -m unittest discover -s tests -v
"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import themelib as L  # noqa: E402
import check as C  # noqa: E402

BASE = {
    "id": "fixture-theme",
    "name": "测试",
    "name_en": "Fixture",
    "author": "tester",
    "license": "MIT",
    "dark": {"surface": "#1e1e2e", "text": "#cdd6f4", "accent": "#89b4fa"},
    "light": {"surface": "#fafafa", "text": "#202020", "accent": "#1e66f5"},
}


def theme(style=None):
    t = dict(BASE)
    if style is not None:
        t["style"] = style
    return t


class StyleValidation(unittest.TestCase):
    def test_valid_names_pass(self):
        self.assertEqual(L.validate_source(theme({"shape": "soft", "layout": "linear"}), "fixture-theme"), [])

    def test_no_style_section_is_allowed(self):
        self.assertEqual(L.validate_source(theme(), "fixture-theme"), [])

    def test_unknown_preset_name_is_named_in_error(self):
        problems = L.validate_source(theme({"shape": "huge"}), "fixture-theme")
        self.assertTrue(any("'huge' 不存在" in p and "style.shape" in p for p in problems), problems)

    def test_numeric_value_is_rejected(self):
        problems = L.validate_source(theme({"shape": 12}), "fixture-theme")
        self.assertTrue(any("不接受自由数值" in p for p in problems), problems)

    def test_boolean_value_is_rejected(self):
        problems = L.validate_source(theme({"translucency": True}), "fixture-theme")
        self.assertTrue(any("必须是预设名" in p for p in problems), problems)

    def test_unknown_group_is_rejected(self):
        problems = L.validate_source(theme({"corner": "soft"}), "fixture-theme")
        self.assertTrue(any("未知预设组 'corner'" in p for p in problems), problems)

    def test_contrast_check_reports_failing_pair(self):
        # 任务 2.5:高亮文字 6.2 对最低 7 的一对必须被报告
        fg, bg = "#777777", "#ffffff"
        ratio = L.contrast_hex(fg, bg)
        problems = []
        C.check_contrast(problems, "fixture", [("高亮文字", fg, bg, 7.0)])
        self.assertTrue(ratio < 7.0)
        self.assertEqual(len(problems), 1)
        self.assertIn("高亮文字", problems[0])

    def test_contrast_thresholds_come_from_shared_source(self):
        self.assertEqual(C.TEXT, L.RULES["contrast"]["text"])
        self.assertEqual(C.SOFT, L.RULES["contrast"]["soft"])


class StyleOutput(unittest.TestCase):
    def test_default_outputs_have_no_style_keys(self):
        weasel = L.render_rime(theme(), squirrel=False)
        squirrel = L.render_rime(theme(), squirrel=True)
        for key in ("style/layout/corner_radius", "style/corner_radius", "style/font_point",
                    "style/translucency", "candidate_list_layout"):
            self.assertNotIn(key, weasel + squirrel)

    def test_weasel_maps_supported_keys_under_patch(self):
        out = L.render_rime(theme({"shape": "soft", "density": "compact"}), squirrel=False)
        self.assertIn("  style/layout/corner_radius: 8", out)
        self.assertIn("  style/layout/margin_x: 6", out)

    def test_squirrel_stacked_and_linear_only_in_squirrel(self):
        sq = L.render_rime(theme({"layout": "stacked"}), squirrel=True)
        wz = L.render_rime(theme({"layout": "stacked"}), squirrel=False)
        self.assertIn("  style/candidate_list_layout: stacked", sq)
        self.assertNotIn("candidate_list_layout", wz)

    def test_squirrel_translucency_is_written(self):
        sq = L.render_rime(theme({"translucency": "translucent"}), squirrel=True)
        self.assertIn("  style/translucency: true", sq)

    def test_unverified_values_never_appear(self):
        # 背景图片和 Weasel 透明色未验证,任何预设都不输出它们
        for g in L.GROUPS:
            for o in L.RULES["groups"][g]["options"]:
                out = L.render_rime(theme({g: o}), squirrel=False) + L.render_rime(theme({g: o}), squirrel=True)
                self.assertNotIn("background_image", out)
                self.assertNotIn("alpha", out)

    def test_fcitx5_has_no_font_or_corner_or_image(self):
        for g, opts in ((g, L.RULES["groups"][g]["options"]) for g in L.GROUPS):
            for o in opts:
                for v in L.VARIANTS:
                    out = L.render_fcitx5(theme({g: o}), v).lower()
                    self.assertNotIn("font", out)
                    self.assertNotIn("corner", out)
                    self.assertNotIn("image", out)

    def test_fcitx5_density_changes_margins(self):
        out = L.render_fcitx5(theme({"density": "compact"}), "light")
        self.assertIn("[InputPanel/TextMargin]\nLeft=4\n", out)
        self.assertIn("[Menu/TextMargin]\nLeft=4\n", out)
        base = L.render_fcitx5(theme(), "light")
        self.assertIn("[InputPanel/TextMargin]\nLeft=6\n", base)

    def test_fcitx5_text_factor_written_into_input_panel_only_when_set(self):
        base = L.render_fcitx5(theme(), "light")
        self.assertNotIn("LabelTextSizeFactor", base)
        large = L.render_fcitx5(theme({"text": "large"}), "light")
        self.assertIn("[InputPanel]\nNormalColor=", large)
        self.assertIn("LabelTextSizeFactor=110", large)
        self.assertIn("CommentTextSizeFactor=110", large)

    def test_unsupported_option_absent_for_platform(self):
        out = L.render_fcitx5(theme({"layout": "stacked"}), "light")
        self.assertNotIn("stacked", out)


class DocumentedExample(unittest.TestCase):
    def test_readme_style_example_passes_validator(self):
        # 任务 2.7:README 里写的 style: 示例必须能通过 2.3 的校验
        import yaml
        text = (ROOT / "README.md").read_text(encoding="utf-8")
        start = text.index("### 可选的 `style:` 段")
        block = text[text.index("```yaml", start) + len("```yaml"):]
        block = block[:block.index("```")]
        example = yaml.safe_load(block)
        self.assertEqual(L.validate_source(theme(example["style"]), "fixture-theme"), [])
        self.assertEqual(set(example["style"]) <= set(L.GROUPS), True)


if __name__ == "__main__":
    unittest.main()
