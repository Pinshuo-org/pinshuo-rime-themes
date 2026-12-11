# 拼说 Rime 主题

[拼说(Pinshuo)](https://github.com/Pinshuo-org/pinshuo) 的公开 Rime 主题仓库:为 Rime 输入法(万象等方案)在 Windows、macOS、Linux 上提供可直接安装的候选窗主题。

*Public Rime themes for Windows, macOS and Linux.*

## 范围

Rime 引擎和方案(如万象)不管外观,候选窗由各平台的前端绘制,主题也跟前端走:

| 平台 | 前端 | 主题形式 |
| --- | --- | --- |
| Windows | 小狼毫(Weasel) | `weasel.custom.yaml` 配色段 |
| macOS | 鼠须管(Squirrel) | `squirrel.custom.yaml` 配色段 |
| Linux | fcitx5-rime | fcitx5 主题(`~/.local/share/fcitx5/themes/`) |

## 目录

一个主题只写一份与平台无关的源 `themes/<id>/theme.yaml`,由脚本生成三个平台的产物并提交进仓库,用户直接下载即可:

```text
themes/<id>/theme.yaml    源:元数据和深浅两套调色板
weasel/<id>.yaml          小狼毫配色段
squirrel/<id>.yaml        鼠须管配色段
fcitx5/<id>/              fcitx5 主题目录
docs/install/             各平台安装说明
```

目录按需创建,详细约定见 `AGENTS.md`。

## 状态

刚起步,还没有主题。布局已定,第一批主题出来时再建对应目录。

## 许可证

Apache-2.0,见 `LICENSE`。
