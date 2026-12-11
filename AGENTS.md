# AGENTS.md

给在本仓库工作的代理看的说明。面向人的介绍见 `README.md`。

## 目标

给 Rime 输入法(万象等方案)在三个平台提供公开主题,用户能直接装:

- Windows:小狼毫(Weasel),`weasel.custom.yaml` 的配色段。
- macOS:鼠须管(Squirrel),`squirrel.custom.yaml` 的配色段。
- Linux:fcitx5-rime,fcitx5 主题(`~/.local/share/fcitx5/themes/<名字>/`)。

主题只管候选窗外观。Rime 引擎和方案不管外观,本仓库不放方案、词库和输入逻辑。

## 布局

目录按需创建:有第一份内容时才建,不放空目录和占位文件。标"计划"的目录还不存在。

- `themes/<id>/theme.yaml`:**唯一的源**。一个主题一个目录,里面是与平台无关的描述:`id`(与目录名一致)、`name`、`name_en`、`author`、`license`,深色 `dark` 和浅色 `light` 各三个基色 `surface`、`text`、`accent`,颜色一律写小写 `#rrggbb`。其余角色(次要文字、高亮行、高亮文字、注释、边框)由 `scripts/themelib.py` 按对比度规则推出,规则与拼说候选卡片(`pinshuo` 仓库 `frontends/ui/src/theme.rs`)一致。现有五套:`dai`(黛青)、`indigo`(靛蓝)、`amber`(琥珀)、`rouge`(胭脂)、`moss`(苔绿)。
- `themes/<id>/preview-light.png`、`preview-dark.png`(计划):预览图。
- `weasel/<id>.yaml`:由源生成的小狼毫补丁,每个主题含浅、深两个配色 `pinshuo_<id>_light`、`pinshuo_<id>_dark`,并把 `style/color_scheme` 指向浅色。可并进 `weasel.custom.yaml`。**颜色是 BGR 顺序 `0xBBGGRR`**,和源里的 RGB 相反,只由生成脚本换算,不要手写。
- `squirrel/<id>.yaml`:同上,鼠须管版本,另外设了 `style/color_scheme_dark`,所以明暗跟随系统。
- `fcitx5/pinshuo-<id>-<light|dark>/theme.conf`:由源生成的 fcitx5 纯色主题(没有图片,所以没有翻页箭头),整个目录复制到 `~/.local/share/fcitx5/themes/`。fcitx5 的主题不分明暗,所以每个主题是两个目录。
- `scripts/`:`themelib.py`(读源、推导角色、渲染、对比度,共用)、`generate.py`(从源生成三个平台的产物,并删掉源里已不存在的主题的旧产物)、`check.py`(检查)。各平台的安装脚本(计划)。
- `docs/install/`(计划):每个平台一份安装说明(`windows.md`、`macos.md`、`linux.md`),写清楚改哪个文件、怎么重新部署。
- `docs/decisions/`(计划):决策记录,一个决定一个文件,文件名 `NNNN-短名.md`。

生成的产物(`weasel/`、`squirrel/`、`fcitx5/`)提交进仓库,让用户不用装工具就能下载。**改主题只改 `themes/` 里的源,再重新生成,不直接改产物。**

## 约定

- 每个主题成对提供深色和浅色,换明暗不换主题。
- 对比度:文字对表面至少 7,次要文字、标签、注释至少 4.5,高亮文字对高亮底至少 7。`scripts/check.py` 从产物里读出实际写进去的颜色再量,不是量推导前的数。
- 主题 id 用小写英文和连字符;`name` 可以是中文。
- 说明文档以中文为主,目录名和标识符用英文。
- 新增平台前端(例如 ibus-rime、Trime)前,先写决策记录再建目录。
- 不要把密钥和令牌提交进来。

## 工作流

本仓库的 `metadata.workflow` 是 `local-hub-source`:在 `main` 上提交,`git push origin main`,NAS 的推送镜像负责同步到 GitHub。不要自己推 `github` 远端,不要强推。

NAS 到 GitHub 用的是推送镜像(会覆盖 GitHub 上多出的分支和标签)。如果以后要用 GitHub Release 或 Actions 在 GitHub 上打标签,先把同步改成 `sync-main`。

## 命令

脚本只用 Python 3 标准库加 PyYAML(`pip install pyyaml`)。

- `python3 scripts/generate.py`:改了 `themes/` 之后运行,重新生成三个平台的产物。
- `python3 scripts/check.py`:检查源的格式;产物与源重新生成的结果逐字一致且没有多余文件;对比度;Rime 补丁能解析、颜色是 6 位 `0xBBGGRR`、选择项指向存在的配色;fcitx5 的 `theme.conf` 有必需的分组。有问题退出码为 1。提交前跑。

## 已验证和没验证的

- 验证过:`scripts/check.py` 在改动产物、改动源、多出文件时会失败。
- 没验证:产物还没有在真实的小狼毫、鼠须管、fcitx5 里加载过。Rime 的键名和 `0xBBGGRR` 取自 `rime/weasel` 和 `rime/squirrel` 的默认 yaml;fcitx5 的分组和键取自上游默认主题 `src/ui/classic/themes/default/theme.conf.in`。小狼毫的默认 yaml 里没有 `color_scheme_dark`,所以小狼毫补丁不设它。
