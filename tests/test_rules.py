"""共用规则文件 shared/theme-rules.json 的测试(只用标准库 unittest)。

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


def rules():
    return copy.deepcopy(json.loads(L.RULES_PATH.read_text(encoding="utf-8")))


class LoadRules(unittest.TestCase):
    def test_shipped_file_loads(self):
        d = L.load_rules()
        self.assertEqual(d["version"], 1)
        self.assertEqual(set(d["groups"]), set(L.GROUPS))
        self.assertEqual(d["platforms"], list(L.PLATFORMS))

    def test_missing_group_is_rejected(self):
        d = rules()
        del d["groups"]["shape"]
        problems = L.validate_rules(d)
        self.assertTrue(any("缺少预设组 shape" in p for p in problems), problems)

    def test_unknown_platform_name_is_rejected(self):
        d = rules()
        d["platforms"].append("ibus-rime")
        problems = L.validate_rules(d)
        self.assertTrue(any("未知平台名 'ibus-rime'" in p for p in problems), problems)

    def test_unknown_group_is_rejected(self):
        d = rules()
        d["groups"]["sparkle"] = copy.deepcopy(d["groups"]["shadow"])
        problems = L.validate_rules(d)
        self.assertTrue(any("未知预设组 'sparkle'" in p for p in problems), problems)

    def test_unverified_option_with_keys_is_rejected(self):
        d = rules()
        d["groups"]["shadow"]["options"]["soft"]["fcitx5"] = {"support": "unverified", "keys": {"x": 1}}
        problems = L.validate_rules(d)
        self.assertTrue(any("却写了 keys" in p for p in problems), problems)

    def test_missing_top_level_section_is_rejected(self):
        d = rules()
        del d["derive"]
        self.assertTrue(any("缺少 derive" in p for p in L.validate_rules(d)))


if __name__ == "__main__":
    unittest.main()
