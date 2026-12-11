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
- 预览图不放在仓库里:`scripts/previews.py` 按主题的实际配色画候选窗示意图(SVG),`site/` 里的脚本编成 AVIF 存到 R2,仓库只留清单 `site/src/data/previews.json`。见下面的"展示站"。
- `weasel/<id>.yaml`:由源生成的小狼毫补丁,每个主题含浅、深两个配色 `pinshuo_<id>_light`、`pinshuo_<id>_dark`,并把 `style/color_scheme` 指向浅色。可并进 `weasel.custom.yaml`。**颜色是 BGR 顺序 `0xBBGGRR`**,和源里的 RGB 相反,只由生成脚本换算,不要手写。
- `squirrel/<id>.yaml`:同上,鼠须管版本,另外设了 `style/color_scheme_dark`,所以明暗跟随系统。
- `fcitx5/pinshuo-<id>-<light|dark>/theme.conf`:由源生成的 fcitx5 纯色主题(没有图片,所以没有翻页箭头),整个目录复制到 `~/.local/share/fcitx5/themes/`。fcitx5 的主题不分明暗,所以每个主题是两个目录。
- `scripts/`:`themelib.py`(读源、推导角色、渲染、对比度,共用)、`generate.py`(从源生成三个平台的产物和展示站数据,并删掉源里已不存在的主题的旧产物)、`check.py`(检查)、`previews.py`(画预览图 SVG)。各平台的安装脚本(计划)。
- `site/`:展示站(Astro,静态;搜索、筛选和详情是渐进增强的一个自家脚本,不开脚本也是完整的静态列表),域名 `rime-themes.hagicode.com`。有自己的 `package.json` 和 `pnpm-lock.yaml`。
- `site/src/data/themes.json`:展示站读的主题数据,由 `generate.py` 从源生成,**不要手改**(`check.py` 会比对)。
- `.github/workflows/`:`site-ci.yml`(PR 检查)、`site-deploy-gh-pages.yml`(发布);`.github/gh-pages/wrangler.jsonc`:发布到 `gh-pages` 的 Worker 配置。
- `.gitea/workflows/sync-main.yml`:NAS 到 GitHub 的 `main` 中转(见"工作流")。
- `docs/install/`(计划):每个平台一份安装说明(`windows.md`、`macos.md`、`linux.md`),写清楚改哪个文件、怎么重新部署。
- `docs/decisions/`(计划):决策记录,一个决定一个文件,文件名 `NNNN-短名.md`。

生成的产物(`weasel/`、`squirrel/`、`fcitx5/`、`site/src/data/themes.json`)提交进仓库,让用户不用装工具就能下载。**改主题只改 `themes/` 里的源,再重新生成,不直接改产物。**

## 约定

- 每个主题成对提供深色和浅色,换明暗不换主题。
- 对比度:文字对表面至少 7,次要文字、标签、注释至少 4.5,高亮文字对高亮底至少 7。`scripts/check.py` 从产物里读出实际写进去的颜色再量,不是量推导前的数。
- 主题 id 用小写英文和连字符;`name` 可以是中文。
- 说明文档以中文为主,目录名和标识符用英文。
- 新增平台前端(例如 ibus-rime、Trime)前,先写决策记录再建目录。
- 不要把密钥和令牌提交进来。

## 工作流

本仓库的 `metadata.workflow` 是 `local-hub-source`:在 `main` 上提交,`git push origin main`,NAS 的 Gitea 是源。不要自己推 `github` 远端,不要强推。

展示站要在 GitHub 上用 Actions 往 `gh-pages` 分支发布,所以 NAS 到 GitHub 不能再用整库推送镜像(它会删掉 GitHub 上多出的分支,`gh-pages` 会被清掉)。改用 `.gitea/workflows/sync-main.yml`:每次推送 `main`、每 30 分钟、可手动触发,只把 `main` 快进推到 GitHub,不用 `--force` 或 `--mirror`;需要组织 `Pinshuo-org` 的 secret `GH_SYNC_TOKEN`(`Pinshuo.Docs` 已在用)。本仓库已在 2026-12-11 从推送镜像切到 `sync-main`(推送镜像已删,首次运行成功,GitHub 的 `main` 与 NAS 一致)。以后不要再给本仓库加推送镜像,否则两边会打架。

## 展示站

`site/` 是 Astro 静态站,中文在 `/`,英文在 `/en/`。设计是"百子柜":每套主题一个抽屉,抽屉面上用 CSS 按主题的真实配色画一个候选窗(明暗跟页面的浅、深切换同步),点开是详情(浅深两个候选窗、写进主题的每个颜色、三平台下载)。设计合约在 `.impeccable/surfaces/`,产品事实在 `PRODUCT.md`,设计系统在 `DESIGN.md`。

- **脚本**:页面只允许两个自家的外部脚本,不含统计(`verify-site.mjs` 检查):`public/mode.js`(首屏前套用已存的明暗选择,几行)和打包出来的 `src/scripts/finder.ts`(搜索、色系筛选、按色号找、排序、明暗切换、详情)。不允许内联脚本、第三方脚本、统计。不开脚本时页面仍是按色相排好的完整列表,每个抽屉有下载链接。
- **规模**:按 100 到 500 套设计。抽屉在服务端全部渲染,浏览器端只切换 `hidden` 和顺序(抽屉用 `content-visibility: auto`),没有虚拟滚动;到上千套再考虑分页或虚拟列表。色系家族(`hue`、`hueDeg`)由 `scripts/themelib.py` 的 `HUE_FAMILIES` 按浅色强调色算出,写进 `themes.json`。
- **压测**:没有 100 套真实主题时,临时把 `site/src/data/themes.json` 换成合成数据(用 `themelib.render_site_data` 生成 130 套左右)构建、截图,看完用 `python3 scripts/generate.py` 还原。不要把合成主题提交进仓库。
- 域名、预览图主机和项目链接只写在 `site/site.config.mjs`。

- 命令(在 `site/` 里):`pnpm install`、`pnpm dev`、`pnpm run verify`(构建并检查 `dist/`)、`pnpm run typecheck`、`pnpm test`、`pnpm run check:registry`。
- 站点接入了 `@hagicode/hagilight`(`astro.config.mjs` 的集成、`BaseLayout.astro` 的页脚)。**PostHog 和同意弹窗已关**(`analytics.posthog.enabled: false`),页脚用 `randomAvatar={false}`,因为头像选择器是脚本;不要打开它们,否则 `verify-site.mjs` 会失败。站点自己写 `sitemap.xml` 和 `robots.txt`,页脚的站点地图链接已指向 `/sitemap.xml`。
- 主题数据来自 `site/src/data/themes.json`。改了 `themes/` 的源,先 `python3 scripts/generate.py` 再看站。

### 预览图流程(AVIF,存 R2)

1. `pnpm run previews`(在 `site/`):`scripts/previews.py` 画每个主题浅、深各一张 SVG,`scripts/encode-previews.mjs` 用 sharp 编成 2x 的 AVIF,文件名带内容哈希(`previews/<id>-<light|dark>.<hash8>.avif`),写到 `site/.previews/`(不进版本库)。需要本机有 Noto Sans CJK 或其他中文字体。
2. `pnpm run previews:upload`:用 Cloudflare 的 `cf` 命令行把 AVIF 传到 R2 桶 `pinshuo-rime-themes`(`--bucket` 或环境变量 `R2_BUCKET` 可改),**全部传完后**才写 `site/src/data/previews.json`。加 `--dry-run` 只列出不上传。需要先 `cf auth login`。不用 `r2u`:它的服务端没有这个桶的目标。
3. `pnpm run previews:check`:从公开域名取回清单里的每一张,必须是 AVIF 且大小一致。
4. 提交 `previews.json`。站点只显示清单里列出的预览;没列出的主题只显示色板,不会出现裂图。部署工作流在构建前也跑一遍 `previews:check`,清单里有而 R2 里没有就停下,不发布。

改了主题颜色或预览图的画法,就重新跑 1 到 4:哈希变了就是新对象,旧对象不会被覆盖,可以之后再清理。预览图是按配色画的示意,不是真实输入法的截图,页面上也这样写。

**注意**:展示站改版后,页面不再引用这些 AVIF,抽屉和详情里的候选窗是用 CSS 按配色实时画的,所以新增主题不必再上传 R2。AVIF 流程和 `previews:check` 保留,留作分享图(og:image)等用途;不需要时可以整体移除。

### 部署

1. 推送 `main`:`site-deploy-gh-pages.yml` 跑 `scripts/check.py`、`check:registry`、`pnpm test`、`previews:check`、`pnpm run verify`,再把 `site/dist/` 加 `.github/gh-pages/wrangler.jsonc` 作为孤儿提交强制发布到 `gh-pages`,最后预热 workers.dev 地址和站点域名。工作流不调用 Cloudflare。
2. Cloudflare Worker `pinshuo-rime-themes` 通过 Workers Builds 连接本仓库,监听 `gh-pages`,部署命令 `npx wrangler deploy`;`workers_dev` 保持开启(预热要用)。自定义域名 `rime-themes.hagicode.com` 挂在 Worker 上,不写在 `wrangler.jsonc` 里。
3. `site-ci.yml` 在 PR 上跑同样的检查(不跑 `previews:check`,不发布)。

### 部署状态(2026-12-11)

已完成:

- R2 桶 `pinshuo-rime-themes`(APAC,Standard)已创建,自定义域名 `rime-themes-img.hagicode.com`(区 `hagicode.com`,最低 TLS 1.2)已绑定,CORS 与 `img-gen` 桶一致(`https://*.hagicode.com` 可 GET);十张 AVIF 已上传,`previews.json` 已写入。
- NAS 上本仓库的推送镜像已删除,`sync-main.yml` 已加到 NAS 的 `main` 并成功运行一次。
- Cloudflare Worker `pinshuo-rime-themes` 已创建(用 `cf deploy` 从 `dist/` 的临时副本部署,配置里 `name` 和 `domains` 已设),自定义域名 `rime-themes.hagicode.com` 已绑定(代理的 `AAAA 100::` 记录由绑定自动创建),`https://rime-themes.hagicode.com/` 和 `/en/` 返回 200,页面里的预览图指向 R2。
- Workers Builds 已连到本仓库的 `gh-pages` 分支(部署命令 `npx wrangler deploy`,预览已开启,构建令牌与 `pinshuo-docs` 相同;Cloudflare 的 GitHub App 早已装在 `Pinshuo-org`)。

还没做:

- 本仓库的改动(展示站、工作流、脚本)还没提交和推送,所以 `gh-pages` 分支还不存在,Workers Builds 还没跑过。当前线上的页面是临时部署的那份 `dist/`;推送 `main` 后由 `site-deploy-gh-pages.yml` 发布 `gh-pages`,再由 Workers Builds 接管。
- workers.dev 地址 `pinshuo-rime-themes.<account>.workers.dev` 现在返回 404,和 `pinshuo-docs` 当时一样:临时部署没开 `workers.dev`,第一次 Workers Build 部署仓库里的 `wrangler.jsonc`(`workers_dev: true`)后才会开。部署工作流的预热在那之前可能报失败,它不会回滚已发布的 `gh-pages`。
- GitHub 上创建 environment `site-production`(可选)。

Cloudflare 一侧的写操作先 `--dry-run` 再执行;账号 id、邮箱和令牌不要写进仓库。

## 命令

脚本只用 Python 3 标准库加 PyYAML(`pip install pyyaml`)。

- `python3 scripts/generate.py`:改了 `themes/` 之后运行,重新生成三个平台的产物和展示站数据。
- `python3 scripts/check.py`:检查源的格式;产物(含 `site/src/data/themes.json`)与源重新生成的结果逐字一致且没有多余文件;对比度;Rime 补丁能解析、颜色是 6 位 `0xBBGGRR`、选择项指向存在的配色;fcitx5 的 `theme.conf` 有必需的分组;每个主题的预览图能画出合法的 SVG。有问题退出码为 1。提交前跑。

## 已验证和没验证的

- 验证过:`scripts/check.py` 在改动产物、改动源、多出文件时会失败。展示站在本机构建、`verify-site.mjs` 通过,`pnpm test` 和 `astro check` 通过;在 Chromium 里用 132 套合成主题(临时数据,已还原)验证过:中英文、浅深、390 宽手机、搜索(名字、色系、`#色号`、空结果)、色系筛选、排序、详情(开合、上一套/下一套、键盘 Esc)、`/` 聚焦搜索,页面脚本零报错。
- 没验证:屏幕阅读器的实际朗读、Safari 和 Firefox(详情的过渡动画依赖 View Transitions,不支持时直接打开);GitHub Actions 的两个工作流还没在真实的 GitHub 上跑过;Workers Builds 还没从 `gh-pages` 构建过。`sync-main.yml` 已在 NAS 上成功运行一次。产物还没有在真实的小狼毫、鼠须管、fcitx5 里加载过。Rime 的键名和 `0xBBGGRR` 取自 `rime/weasel` 和 `rime/squirrel` 的默认 yaml;fcitx5 的分组和键取自上游默认主题 `src/ui/classic/themes/default/theme.conf.in`。小狼毫的默认 yaml 里没有 `color_scheme_dark`,所以小狼毫补丁不设它。
