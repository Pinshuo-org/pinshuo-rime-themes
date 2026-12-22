"""拼说主题文件 pinshuo/<id>.json 的渲染和检查。规则同 pinshuo 仓库 crates/pinshuo-config/src/themes.rs。

运行:python3 -m unittest discover -s tests -v
"""

import copy
import json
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
    "style": {"shape": "soft", "layout": "stacked"},
}


def problems_for(t, text=None):
    rel = f"pinshuo/{t['id']}.json"
    out = []
    C.check_pinshuo(out, rel, L.render_pinshuo(t) if text is None else text, {t["id"]: t})
    return out


class Render(unittest.TestCase):
    def test_file_holds_exactly_the_name_and_the_source_base_colours(self):
        doc = json.loads(L.render_pinshuo(BASE))
        self.assertEqual(doc, {"name": "测试", "dark": BASE["dark"], "light": BASE["light"]})

    def test_layout_matches_the_pinshuo_builtin_files(self):
        self.assertEqual(
            L.render_pinshuo(BASE),
            '{\n  "name": "测试",\n'
            '  "dark": { "surface": "#1e1e2e", "text": "#cdd6f4", "accent": "#89b4fa" },\n'
            '  "light": { "surface": "#fafafa", "text": "#202020", "accent": "#1e66f5" }\n}\n',
        )

    def test_quotes_in_the_name_are_escaped(self):
        t = copy.deepcopy(BASE)
        t["name"] = 'a "b"'
        self.assertEqual(json.loads(L.render_pinshuo(t))["name"], 'a "b"')

    def test_catalog_themes_get_a_file_and_a_site_link(self):
        themes = L.load_sources()
        files = L.render_all(themes)
        data = json.loads(files[L.SITE_DATA])
        for t, item in zip(themes, data["themes"]):
            self.assertIn(f"pinshuo/{t['id']}.json", files)
            self.assertEqual(item["files"]["pinshuo"], f"pinshuo/{t['id']}.json")


class Check(unittest.TestCase):
    def test_generated_file_passes(self):
        self.assertEqual(problems_for(BASE), [])

    def test_every_catalog_theme_can_be_installed_in_pinshuo(self):
        for t in L.load_sources():
            self.assertEqual(L.pinshuo_problems(t), [], t["id"])

    def test_reserved_and_long_ids_are_reported(self):
        for bad in ("dai", "moss", "system", "a" * 33):
            t = copy.deepcopy(BASE)
            t["id"] = bad
            self.assertTrue(problems_for(t), bad)

    def test_long_name_is_reported(self):
        t = copy.deepcopy(BASE)
        t["name"] = "长" * 25
        self.assertTrue(any("name" in p for p in problems_for(t)))

    def test_extra_key_or_missing_variant_is_reported(self):
        doc = json.loads(L.render_pinshuo(BASE))
        doc["author"] = "x"
        self.assertTrue(problems_for(BASE, json.dumps(doc)))
        doc = json.loads(L.render_pinshuo(BASE))
        del doc["dark"]
        self.assertTrue(problems_for(BASE, json.dumps(doc)))

    def test_colour_that_differs_from_the_source_is_reported(self):
        doc = json.loads(L.render_pinshuo(BASE))
        doc["light"]["accent"] = "#000000"
        self.assertTrue(any("light.accent" in p for p in problems_for(BASE, json.dumps(doc))))

    def test_broken_json_is_reported(self):
        self.assertTrue(problems_for(BASE, "{"))


if __name__ == "__main__":
    unittest.main()
