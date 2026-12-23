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

拼说自己的候选卡片也能用这些主题:每套另外生成一个拼说主题文件 `pinshuo/<id>.json`(拼说决策 0073 的格式)。

## 主题

100 套,每套都有浅色和深色,按常见软件、AI 工具、开发者生态、硬件出行与消费品牌等产品特征归类,例如微信(`wechat`)、QQ(`qq`)、Facebook(`facebook`)、特斯拉(`tesla`)、YouTube(`youtube`)、GitHub(`github`)、Claude(`claude`)、Spotify(`spotify`)。完整列表见展示站或 `themes/` 目录。配色与拼说自己的候选卡片一致,文字对底色的对比度至少 7。

## 安装

> 产物还没有在真实的前端里加载验证过,装完如果不生效,请开一个 issue。

- **Windows(小狼毫)**:把 `weasel/<id>.yaml` 里 `patch:` 下面的内容并进 `weasel.custom.yaml`,重新部署。默认用浅色;要深色,把 `style/color_scheme` 改成 `pinshuo_<id>_dark`。
- **macOS(鼠须管)**:把 `squirrel/<id>.yaml` 里 `patch:` 下面的内容并进 `squirrel.custom.yaml`,重新部署。浅色和深色跟随系统。
- **Linux(fcitx5-rime)**:把 `fcitx5/pinshuo-<id>-light` 或 `-dark` 整个目录复制到 `~/.local/share/fcitx5/themes/`,在 `~/.config/fcitx5/conf/classicui.conf` 里设 `Theme=pinshuo-<id>-light`(或 `-dark`),重启 fcitx5。
- **拼说**:在拼说设置面板的「通用 → 主题库」里点「浏览主题库」,搜索后直接安装、使用;或运行 `pinshuo theme search 绿`、`pinshuo theme install <id> --use`。客户端读的是站点发布的索引 `https://rime-themes.hagicode.com/pinshuo/themes.json`,单个文件在 `/pinshuo/themes/<id>.json`。也可以手动把 `pinshuo/<id>.json` 原名放进拼说配置目录的 `themes/`(默认 `~/.config/pinshuo/themes/`),在设置面板里选它,或运行 `pinshuo config set candidate-theme <id>`。不用重启;浅色和深色按拼说自己的 `candidate-scheme`。样式预设(圆角、间距等)对拼说不起作用。

## 展示站

[rime-themes.hagicode.com](https://rime-themes.hagicode.com)(Astro 静态站,源码在 `site/`):每套主题一个抽屉,可按名字、色系或色号搜索,点开看浅色、深色的候选窗和每个颜色,下载各平台的文件。按 100 套以上设计。候选窗是按主题配色实时画的示意。流程、命令和部署见 `AGENTS.md` 的"展示站"。

## 目录

一个主题只写一份与平台无关的源 `themes/<id>/theme.yaml`(三个基色,深浅各一组),由脚本生成三个平台的产物和拼说主题文件并提交进仓库,用户直接下载即可:

```text
themes/<id>/theme.yaml            源
weasel/<id>.yaml                  小狼毫补丁(浅、深两个配色)
squirrel/<id>.yaml                鼠须管补丁(浅、深两个配色)
fcitx5/pinshuo-<id>-<light|dark>/ fcitx5 主题目录
pinshuo/<id>.json                 拼说主题文件(名字加深浅两组基色)
scripts/                          generate.py 生成,check.py 检查
site/                             展示站(Astro),site/src/data/themes.json 是生成的数据
```

改主题只改源,再运行 `python3 scripts/generate.py`,提交前运行 `python3 scripts/check.py`(需要 PyYAML)。详细约定见 `AGENTS.md`。

### 可选的 `style:` 段

源里可以加一段 `style:`,只选预设名,不接受数字。没有这一段的主题,产物与以前逐字节相同。

```yaml
style:
  shape: soft
  density: compact
  text: large
  shadow: soft
  translucency: translucent
  layout: stacked
```

| 组 | 可选的名字(第一个是默认) | 说明 |
| --- | --- | --- |
| `shape` | `standard`、`soft`、`sharp` | 圆角。fcitx5 不支持 |
| `density` | `standard`、`compact`、`cozy` | 间距。fcitx5 写文字和内容边距 |
| `text` | `standard`、`small`、`large` | 字号与行高。fcitx5 写标签和注释的字号系数 |
| `shadow` | `standard`、`none`、`soft` | 阴影。fcitx5 不支持 |
| `translucency` | `standard`、`translucent` | 半透明。只有 Squirrel 支持 |
| `layout` | `horizontal`、`vertical`、`stacked`、`linear` | `stacked`、`linear` 只有 Squirrel 支持 |

预设的值和每个平台的键写在 `shared/theme-rules.json`。某个平台不支持或还没验证的选项不输出,对应的键不会出现在该平台的文件里。哪些键已经在上游源码中找到、哪些还未验证,见 `docs/decisions/0001-custom-theme-editor-route.md`。

## 状态

100 套主题已完成(浅、深各一组,对比度检查通过)。展示站按 100 套以上设计(搜索、色系筛选、按色号找),代码和发布流程已写好,站点上线还在准备中(见 `AGENTS.md` 的"部署状态")。还没有各平台的详细安装文档(`docs/install/`)。

## 许可证

Apache-2.0,见 `LICENSE`。
