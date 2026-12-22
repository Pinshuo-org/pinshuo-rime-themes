#!/usr/bin/env python3
"""从 themes/*/theme.yaml 生成小狼毫、鼠须管、fcitx5 的产物和拼说的主题文件。

用法:python3 scripts/generate.py
会写入 weasel/、squirrel/、fcitx5/、pinshuo/,并删除源里已经不存在的主题的旧产物。
"""

import sys

import themelib as L


def main():
    try:
        themes = L.load_sources()
    except ValueError as e:
        print(f"源有问题:{e}", file=sys.stderr)
        return 1
    if not themes:
        print("themes/ 里没有主题", file=sys.stderr)
        return 1
    files = L.render_all(themes)
    for rel in sorted(L.existing_outputs() - set(files)):
        (L.ROOT / rel).unlink()
        print(f"删除 {rel}")
    for rel, text in sorted(files.items()):
        path = L.ROOT / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists() or path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8")
            print(f"写入 {rel}")
    # 删除空目录
    for d in (L.WEASEL, L.SQUIRREL, L.FCITX5, L.PINSHUO):
        if d.is_dir():
            for sub in sorted((p for p in d.rglob("*") if p.is_dir()), reverse=True):
                if not any(sub.iterdir()):
                    sub.rmdir()
    print(f"{len(themes)} 个主题,{len(files)} 个文件")
    return 0


if __name__ == "__main__":
    sys.exit(main())
