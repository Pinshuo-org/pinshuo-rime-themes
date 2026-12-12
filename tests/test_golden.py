"""金样本是否过期(任务 2.6)。改了共用规则或映射却没有重新生成时,这里会失败。

运行:python3 -m unittest discover -s tests -v
重新生成:python3 scripts/write_goldens.py
"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import themelib as L  # noqa: E402
import write_goldens as W  # noqa: E402


class Golden(unittest.TestCase):
    def test_golden_files_are_current(self):
        stale = []
        for rel, text in sorted(W.build().items()):
            path = W.GOLDEN / rel
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                stale.append(rel)
        self.assertEqual(stale, [], "金样本过期,运行 python3 scripts/write_goldens.py")

    def test_no_extra_golden_files(self):
        expected = set(W.build())
        on_disk = {str(p.relative_to(W.GOLDEN)) for p in W.GOLDEN.rglob("*") if p.is_file()}
        self.assertEqual(sorted(on_disk - expected), [], "多出的金样本,运行 python3 scripts/write_goldens.py")

    def test_build_is_deterministic(self):
        self.assertEqual(W.build(), W.build())

    def test_catalog_default_outputs_match_committed_files(self):
        # 100 套主题默认样式的产物就是仓库里提交的文件
        themes = L.load_sources()
        self.assertEqual(len(themes), 100, "目录里应有 100 套主题")
        for rel, text in L.render_all(themes).items():
            if rel == L.SITE_DATA:
                continue
            self.assertEqual((ROOT / rel).read_text(encoding="utf-8"), text, rel)


if __name__ == "__main__":
    unittest.main()
