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

- `themes/<id>/theme.yaml`(计划):**唯一的源**。一个主题一个目录,里面是与平台无关的描述:`id`、`name`、`author`、`license`、深色和浅色两套调色板(表面色、文字色、次要文字色、强调色、高亮色等),颜色一律写 RGB 十六进制 `#rrggbb`。
- `themes/<id>/preview-light.png`、`preview-dark.png`(计划):预览图。
- `weasel/<id>.yaml`(计划):由源生成的小狼毫配色段,可直接粘进 `weasel.custom.yaml`。**颜色是 BGR 顺序 `0xBBGGRR`**,和源里的 RGB 相反,只由生成脚本换算,不要手写。
- `squirrel/<id>.yaml`(计划):同上,鼠须管版本。
- `fcitx5/<id>/`(计划):由源生成的 fcitx5 主题目录(`theme.conf` 加所需图片),整个目录复制到 `~/.local/share/fcitx5/themes/`。
- `scripts/`(计划):`generate`(从 `themes/*/theme.yaml` 生成三个平台的产物)、`check`(检查产物与源一致、对比度达标)、各平台的安装脚本。
- `docs/install/`(计划):每个平台一份安装说明(`windows.md`、`macos.md`、`linux.md`),写清楚改哪个文件、怎么重新部署。
- `docs/decisions/`(计划):决策记录,一个决定一个文件,文件名 `NNNN-短名.md`。

生成的产物(`weasel/`、`squirrel/`、`fcitx5/`)提交进仓库,让用户不用装工具就能下载。**改主题只改 `themes/` 里的源,再重新生成,不直接改产物。**

## 约定

- 每个主题成对提供深色和浅色,换明暗不换主题。
- 对比度:文字对表面至少 7,次要文字和强调色至少 4.5,由 `scripts/check` 逐主题核对。
- 主题 id 用小写英文和连字符;`name` 可以是中文。
- 说明文档以中文为主,目录名和标识符用英文。
- 新增平台前端(例如 ibus-rime、Trime)前,先写决策记录再建目录。
- 不要把密钥和令牌提交进来。

## 工作流

本仓库的 `metadata.workflow` 是 `local-hub-source`:在 `main` 上提交,`git push origin main`,NAS 的推送镜像负责同步到 GitHub。不要自己推 `github` 远端,不要强推。

NAS 到 GitHub 用的是推送镜像(会覆盖 GitHub 上多出的分支和标签)。如果以后要用 GitHub Release 或 Actions 在 GitHub 上打标签,先把同步改成 `sync-main`。

## 命令

目前没有构建和测试命令。`scripts/` 建好后在这里补上。
