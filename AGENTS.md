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

- `themes/<id>/theme.yaml`:**唯一的源**。一个主题一个目录,里面是与平台无关的描述:`id`(与目录名一致)、`name`、`name_en`、`author`、`license`,深色 `dark` 和浅色 `light` 各三个基色 `surface`、`text`、`accent`,颜色一律写小写 `#rrggbb`。其余角色(次要文字、高亮行、高亮文字、注释、边框)由 `scripts/themelib.py` 按对比度规则推出,规则与拼说候选卡片(`pinshuo` 仓库 `frontends/ui/src/theme.rs`)一致。现有 100 套,按流行软件、AI 大模型、开发工具、科技系统、汽车硬件、电商金融、游戏主机与经典消费品牌等产品特征归类(例如 `wechat`、`qq`、`facebook`、`tesla`、`youtube`、`github`、`claude`、`spotify`)。新增主题只加 `themes/<id>/theme.yaml`,再 `python3 scripts/generate.py`。
- 展示站不用图片:候选窗是页面里用 CSS 按主题配色实时画的,仓库里没有预览图,也没有图片存储(R2)。
- `weasel/<id>.yaml`:由源生成的小狼毫补丁,每个主题含浅、深两个配色 `pinshuo_<id>_light`、`pinshuo_<id>_dark`,并把 `style/color_scheme` 指向浅色。可并进 `weasel.custom.yaml`。**颜色是 BGR 顺序 `0xBBGGRR`**,和源里的 RGB 相反,只由生成脚本换算,不要手写。
- `squirrel/<id>.yaml`:同上,鼠须管版本,另外设了 `style/color_scheme_dark`,所以明暗跟随系统。
- `pinshuo/<id>.json`:由源生成的拼说主题文件(`pinshuo` 仓库决策 0073 的格式,规则在 `crates/pinshuo-config/src/themes.rs`):只有 `name` 和深浅两组三个基色,原样取自源,其余角色由拼说按同一套规则推出;文件名就是拼说里的主题 id。拼说的限制:id 最长 32 个字符、`name` 最长 24 个字符、不能和拼说内置主题(`dai`、`indigo`、`amber`、`rouge`、`moss`)或 `system` 重名,`check.py` 查这几条(`themelib.pinshuo_problems`)。样式预设对拼说不起作用,所以拼说不在 `shared/theme-rules.json` 的 `platforms` 里,也不在编辑器的预览平台标签里;拼说加了新的主题格式时,同步改 `themelib.render_pinshuo`、TypeScript 的 `renderPinshuo` 和这里。站点另把它们发布成拼说的主题库(`pinshuo` 仓库决策 0075):`/pinshuo/themes.json` 是索引(`format` 为 `pinshuo-theme-index`,`version` 1,每条有 `id`、`name`、`nameEn`、`author`、`license`、`hue`、`file` 和内联的 `theme`),`/pinshuo/themes/<id>.json` 是逐字节等于仓库 `pinshuo/<id>.json` 的单个文件;代码在 `site/src/lib/pinshuo-index.ts` 和 `site/src/pages/pinshuo/`,构建检查 `site/scripts/built-checks/pinshuo-index.test.mjs`(随 `pnpm run verify` 跑)核对 id 与顺序、拼说的限制和文件一致。拼说的客户端(`pinshuo theme search/install`、设置面板的「主题库」)读这个索引;改索引的字段要兼容旧客户端,不兼容的改动才升 `version`,并同步改拼说的 `crates/pinshuo-config/src/theme_index.rs`。
- `fcitx5/pinshuo-<id>-<light|dark>/theme.conf`:由源生成的 fcitx5 纯色主题(没有图片,所以没有翻页箭头),整个目录复制到 `~/.local/share/fcitx5/themes/`。fcitx5 的主题不分明暗,所以每个主题是两个目录。
- `shared/theme-rules.json`:共用规则(推导常数、对比度阈值、`style:` 预设目录、各平台映射和支持状态)。`scripts/themelib.py` 和浏览器编辑器都读它,不要在代码里另写一份。
- `scripts/`:`themelib.py`(读源、推导角色、渲染、对比度,共用)、`generate.py`(从源生成三个平台的产物、拼说主题文件和展示站数据,并删掉源里已不存在的主题的旧产物)、`check.py`(检查)。各平台的安装脚本(计划)。
- `site/`:展示站(Astro,静态;搜索、筛选和详情是一个自家脚本,站点按开启脚本设计),域名 `rime-themes.hagicode.com`。有自己的 `package.json` 和 `pnpm-lock.yaml`。
- `site/src/data/themes.json`:展示站读的主题数据,由 `generate.py` 从源生成,**不要手改**(`check.py` 会比对)。
- `.github/workflows/`:`site-ci.yml`(PR 检查)、`site-deploy-gh-pages.yml`(发布);`.github/gh-pages/wrangler.jsonc`:发布到 `gh-pages` 的 Worker 配置。
- `.gitea/workflows/sync-main.yml`:NAS 到 GitHub 的 `main` 中转(见"工作流")。
- `docs/install/`(计划):每个平台一份安装说明(`windows.md`、`macos.md`、`linux.md`),写清楚改哪个文件、怎么重新部署。
- `docs/decisions/`(计划):决策记录,一个决定一个文件,文件名 `NNNN-短名.md`。

生成的产物(`weasel/`、`squirrel/`、`fcitx5/`、`pinshuo/`、`site/src/data/themes.json`)提交进仓库,让用户不用装工具就能下载。**改主题只改 `themes/` 里的源,再重新生成,不直接改产物。**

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

`site/` 是 Astro 静态站,按哈基 light 站点的默认规则做 10 种语言(`en-US`、`zh-CN`、`zh-Hant`、`ja-JP`、`ko-KR`、`de-DE`、`fr-FR`、`es-ES`、`pt-BR`、`ru-RU`),每种语言一个路由 `/<locale>/`,入口语言 `en-US`;根路径 `/` 是哈基 light 的开屏跳转页(`RootTransit`),按默认配置跳到 `/en-US/` 并列出其余语言链接。旧的 `/en/` 已去掉,不做兼容。设计是"百子柜":每套主题一个抽屉,抽屉面上用 CSS 按主题的真实配色画一个候选窗(明暗跟页面的浅、深切换同步),点开是详情(浅深两个候选窗、写进主题的每个颜色、三平台和拼说的下载)。设计合约在 `.impeccable/surfaces/`,产品事实在 `PRODUCT.md`,设计系统在 `DESIGN.md`。

- **多语言(hagi18n)**:界面文案是 YAML,在 `site/src/i18n/locales/<locale>/{site,finder,detail,install,editor}.yml`,基准 `en-US`,配置 `site/hagi18n.yaml`;`site/src/i18n/index.ts` 在构建时读取。改文案先改 `en-US`,再同步其余 9 种语言,然后在 `site/` 里跑 `hagi18n audit` 和 `hagi18n doctor`。`auditIdenticalAllowlist` 只认源码仓库 `repos/hagi18n` 的构建(`node <hagi18n>/dist/cli.js audit`);npm 上的 `@hagicode/hagi18n@0.2.0` 还不认它,会把白名单里的值报成相同。语言范围同时写在 `src/i18n/index.ts`、`astro.config.mjs` 的 `i18n`、`scripts/verify-site.mjs` 和 `hagi18n.yaml`,`pnpm test` 会检查它们一致。中文名只在 `zh-CN`、`zh-Hant` 显示,其余语言显示英文名;候选窗里的示例词(拼说等)在所有语言里都是中文,是输入法的示例,不翻译。
- **开屏跳转页**:`src/pages/index.astro` 用 `@hagicode/hagilight-core/RootTransit`,保持默认:`noindex`,带它自己的脚本,默认还会向 `img-gen.hagicode.com` 请求一张开屏图。下面"两个自家脚本"的限制只管 `/<locale>/` 页面,不管这个根页;`verify-site.mjs` 对根页单独检查(`verifyTransit`)。
- **脚本**(`/<locale>/` 页面):页面的自家外部脚本最多六个(`verify-site.mjs` 检查):`public/mode.js`(首屏前套用已存的明暗选择,几行)、打包出来的 `src/scripts/finder.ts`(搜索、色系筛选、按色号找、排序、明暗切换、详情)、hagi Light 的页脚模块,以及四个统计模块(PostHog、Google Analytics、51LA、同意弹窗)。内联脚本只允许 hagi Light 的统计数据块(`type="application/json"`,带 `data-hagilight-analytics` 标记或同意弹窗配置),不含代码;其余内联脚本、第三方脚本和直接加载的统计标签一律不允许。首页默认交错展示不同色系;抽屉上不放下载行,三平台和拼说的下载链接在详情里,由脚本从抽屉的 `data-dl-*` 属性填入;拼说那一项不对应操作系统,不会标成“你的系统”。站点按开启脚本设计,不再保证无脚本时的下载入口。开启脚本可手动切换为按色相排序。
- **编辑器**(`/editor/<locale>/`,决定见 `docs/decisions/0001-custom-theme-editor-route.md`):浏览器里改基色、看三平台的候选窗、导出四个平台文件、拼说主题文件和源。主题的编辑、保存、导出、导入在浏览器本地完成,编辑器自己不把主题数据发到任何地方;页面不再要求“零网络调用”(已移除:没有对 fetch、XHR、sendBeacon 等的测试,也没有对源码的扫描),因为页面带统计。路由不放在 `/<locale>/` 下,所以不会放宽语言页的规则。首页进入编辑器有三处:顶部导航(不带主题)、每张抽屉卡片上的“编辑”小链接、详情浮层里的“在编辑器中打开”,后两者链接到 `/editor/<locale>/?from=<主题 id>`,编辑器启动时用 `model.ts` 的 `startIdFromSearch` 读出 id,从该目录主题起步,id 找不到就退回第一套。编辑器页不用 `BaseLayout`,但页面外壳与语言页一致;页顶的站点头部与首页是同一份(`site/src/components/SiteHeader.astro` 加 `site/src/styles/header.css`,改头部只改这两个文件,语言菜单按 `page` 指回当前页):同样的 head(`/favicon.svg`、字体预加载、`color-scheme`、canonical 与 hreflang 指向 `/editor/<locale>/`、og)、同一个 `/mode.js`(跟随语言页存下的明暗选择)和同一个 hagi Light 页脚(`randomAvatar={false}`);同样的统计和同意弹窗(`AnalyticsHead.astro` 加页底的 `CookieConsent`,与语言页共用,访客同意前不发送数据),页面上是一个 `client:only="react"` 的 island 加 `<noscript>` 提示。编辑器的样式只从 `src/styles/editor.css` 引入,不进全站 CSS。`verify-site.mjs` 有两个范围:`locale-pages`(规则不变;语言页不能有 island 标记,不能引用编辑器 island 的 `component-url` / `renderer-url` 模块,样式表只能是 `/_astro/` 下的 CSS)和 `editor-pages`(只允许 `/_astro/` 下的站内模块和 `/mode.js`,加上按 SHA-256 固定的两个 Astro 内联引导脚本;必须有 canonical、hreflang、图标链接、hagi Light 页脚和同意弹窗;内联脚本只允许 hagi Light 的统计数据块;除这三个 hagi Light 统计提供方外,不能有追踪代码和第三方资源)。Astro 或 `@astrojs/react` 升级后哈希会变,`editor-pages` 会失败,这时按决定记录 §3 重新核对并更新 `EDITOR_INLINE_HASHES`。
- **编辑器的布局**:预览优先。顶部是一条预览横带:平台标签(Weasel、Squirrel、fcitx5)加浅色、深色两个候选窗并排;标签与"预览与导出的目标平台"是同一个状态,默认平台由浏览器的系统决定(`model.ts` 的 `detectPlatform`:Windows → Weasel,macOS → Squirrel,Linux → fcitx5,手机和认不出的退回 Weasel)。下面是工作区:四列面板(起点/保存/导入、基色/对比度/平台支持、样式预设、导出),每个面板标题是展开/收起按钮(`components/Section.tsx`,收起只是 `hidden`,状态不丢;平台支持表和导入默认收起)。≥80rem 时页面撑满视口,四列各自滚动,控件尽量都在一屏里;窄屏单列,顺序是 起点 → 预览 → 基色 → 预设 → 对比度 → 导出 → 平台支持 → 保存 → 导入。样式在 `site/src/styles/editor.css` 的 `.ed-*` 与 `.pv-*`(预览按横带自己的宽度用容器查询)。编辑器页没有 Tailwind preflight,`editor.css` 用 `:where()` 把标题、段落、列表、fieldset 的默认外边距归零。换主题、换预设和换平台标签时用 View Transitions 移动两个候选窗(不支持或减少动态效果时直接切换);打字改颜色不走过渡。
- **编辑器的验证**:`pnpm run verify` 构建后同时检查 10 个语言页、10 个编辑器页和根过渡页;`pnpm test` 运行 node 测试和 vitest 的编辑器组件测试(`src/editor/__tests__`);其中 `theme-engine`、`theme-export`、`theme-source` 测试 TypeScript 引擎与 `scripts/themelib.py` 的逐字节一致(金样本在 `tests/golden/`,由 `python3 scripts/write_goldens.py` 生成)。编辑器文案的键集合和占位符在十种语言里一致(`keys.test.ts`),`hagi18n audit` 与 `hagi18n doctor` 用 `repos/hagi18n` 的构建运行。`pnpm run check:layout` 在 `dist/` 上检查十种语言在 320–1280px 的横向溢出和文字裁切,需要 playwright-core 和 Chromium,不在 CI 里运行,结果记在决定记录 §5。Python 侧用 `python3 -m unittest discover -s tests` 运行。
- **规模**:按 100 到 500 套设计。抽屉在服务端全部渲染,浏览器端只切换 `hidden` 和顺序(抽屉用 `content-visibility: auto`),没有虚拟滚动;到上千套再考虑分页或虚拟列表。色系家族(`hue`、`hueDeg`)由 `scripts/themelib.py` 的 `HUE_FAMILIES` 按浅色强调色算出,写进 `themes.json`。
- **压测**:要试远多于 100 套的规模时,临时把 `site/src/data/themes.json` 换成合成数据(用 `themelib.render_site_data` 生成 130 套左右)构建、截图,看完用 `python3 scripts/generate.py` 还原。不要把合成主题提交进仓库。
- 域名和项目链接只写在 `site/site.config.mjs`。

- 命令(在 `site/` 里):`pnpm install`、`pnpm dev`、`pnpm run verify`(构建并检查 `dist/`)、`pnpm run typecheck`、`pnpm test`、`pnpm run check:registry`。
- 站点接入了 `@hagicode/hagilight`(`astro.config.mjs` 的 `hagilight()`、`BaseLayout.astro` 的页脚)。**统计默认开启**:PostHog、Google Analytics(`G-EN03FMT2Q4`)和 51LA(`L6b88a5yK4h2Xnci`),都是 hagi Light 的共享默认 ID,在 `src/components/AnalyticsHead.astro` 里用 `PostHog`、`GoogleAnalytics`、`Analytics51LA` 组件(`consent`)组合,`BaseLayout.astro` 和编辑器页的 `<head>` 都引入它,页底的 `CookieConsent` 是唯一的同意弹窗。访客同意前不发送数据。因此 `astro.config.mjs` 里 `hagilight()` 的 PostHog 要保持 `enabled: false`,否则会出现两个弹窗。这些 ID 是 HagiCode 的,拼说的访问数据会进入它们;要换 ID,改 `AnalyticsHead.astro` 里的两个常量。改统计设置时同步改 `verify-site.mjs` 和这里的说明。根路径 `/` 是 RootTransit 过渡页,没有统计,只转到 `/en-US/` 等页面。页脚用 `randomAvatar={false}`,因为头像选择器是脚本。站点自己写 `sitemap.xml` 和 `robots.txt`,页脚的站点地图链接已指向 `/sitemap.xml`。
- 主题数据来自 `site/src/data/themes.json`。改了 `themes/` 的源,先 `python3 scripts/generate.py` 再看站。

### 部署

1. 推送 `main`:`site-deploy-gh-pages.yml` 的 build 作业跑 `scripts/check.py`、`check:registry`、`pnpm test`、`pnpm run verify`,再用 `deploy:payload` 把 `.github/gh-pages/wrangler.jsonc` 和 `site/dist/` 装进一个已校验的 artifact;deploy 作业(环境 `site-production`)下载它,用 `peaceiris/actions-gh-pages` 以孤儿提交强制发布到 `gh-pages`,最后预热 workers.dev 地址和站点域名。工作流不调用 Cloudflare。
2. Cloudflare Worker `pinshuo-rime-themes` 通过 Workers Builds 连接本仓库,监听 `gh-pages`,部署命令 `npx wrangler deploy`;`workers_dev` 保持开启(预热要用)。自定义域名 `rime-themes.hagicode.com` 挂在 Worker 上,不写在 `wrangler.jsonc` 里。
3. `site-ci.yml` 在 PR 上跑同样的检查(不发布)。

### 部署状态(2026-12-11)

已完成:

- NAS 上本仓库的推送镜像已删除,`sync-main.yml` 已加到 NAS 的 `main` 并成功运行一次。
- Cloudflare Worker `pinshuo-rime-themes` 已创建(用 `cf deploy` 从 `dist/` 的临时副本部署,配置里 `name` 和 `domains` 已设),自定义域名 `rime-themes.hagicode.com` 已绑定(代理的 `AAAA 100::` 记录由绑定自动创建),`https://rime-themes.hagicode.com/` 返回 200(语言页改为 `/<locale>/` 之后需重新部署并核对),页面里的预览图指向 R2。
- Workers Builds 已连到本仓库的 `gh-pages` 分支(部署命令 `npx wrangler deploy`,预览已开启,构建令牌与 `pinshuo-docs` 相同;Cloudflare 的 GitHub App 早已装在 `Pinshuo-org`)。
- 早先放预览图的 R2 桶 `pinshuo-rime-themes` 和自定义域名 `rime-themes-img.hagicode.com` 已在 2026-12-11 删除(站点已不引用,桶里只有十张 AVIF)。

还没做:

- 本仓库的改动(展示站、工作流、脚本)还没提交和推送,所以 `gh-pages` 分支还不存在,Workers Builds 还没跑过。当前线上的页面是临时部署的那份 `dist/`;推送 `main` 后由 `site-deploy-gh-pages.yml` 发布 `gh-pages`,再由 Workers Builds 接管。
- workers.dev 地址 `pinshuo-rime-themes.<account>.workers.dev` 现在返回 404,和 `pinshuo-docs` 当时一样:临时部署没开 `workers.dev`,第一次 Workers Build 部署仓库里的 `wrangler.jsonc`(`workers_dev: true`)后才会开。部署工作流的预热在那之前可能报失败,它不会回滚已发布的 `gh-pages`。
- GitHub 上创建 environment `site-production`(可选)。

Cloudflare 一侧的写操作先 `--dry-run` 再执行;账号 id、邮箱和令牌不要写进仓库。

## 命令

脚本只用 Python 3 标准库加 PyYAML(`pip install pyyaml`)。

- `python3 scripts/generate.py`:改了 `themes/` 之后运行,重新生成三个平台的产物、拼说主题文件和展示站数据。
- `python3 scripts/check.py`:检查源的格式;产物(含 `site/src/data/themes.json`)与源重新生成的结果逐字一致且没有多余文件;对比度;Rime 补丁能解析、颜色是 6 位 `0xBBGGRR`、选择项指向存在的配色;fcitx5 的 `theme.conf` 有必需的分组;主题 id 不重复。有问题退出码为 1。提交前跑。

## 已验证和没验证的

- 验证过:`scripts/check.py` 在改动产物、改动源、多出文件时会失败。展示站在本机构建、`verify-site.mjs` 通过,`pnpm test` 和 `astro check` 通过;在 Chromium 里用 132 套合成主题(当时只有 5 套真实主题)(临时数据,已还原)验证过:中英文、浅深、390 宽手机、搜索(名字、色系、`#色号`、空结果)、色系筛选、排序、详情(开合、上一套/下一套、键盘 Esc)、`/` 聚焦搜索,页面脚本零报错。
- 没验证:屏幕阅读器的实际朗读、Safari 和 Firefox(详情的过渡动画依赖 View Transitions,不支持时直接打开);GitHub Actions 的两个工作流还没在真实的 GitHub 上跑过;Workers Builds 还没从 `gh-pages` 构建过。`sync-main.yml` 已在 NAS 上成功运行一次。产物还没有在真实的小狼毫、鼠须管、fcitx5 里加载过。Rime 的键名和 `0xBBGGRR` 取自 `rime/weasel` 和 `rime/squirrel` 的默认 yaml;fcitx5 的分组和键取自上游默认主题 `src/ui/classic/themes/default/theme.conf.in`。小狼毫的默认 yaml 里没有 `color_scheme_dark`,所以小狼毫补丁不设它。
- 拼说主题文件(2026-12-22):用 `pinshuo` 仓库当时工作树(决策 0073 刚实现、尚未提交)编出的命令行,把 100 个 `pinshuo/*.json` 放进临时配置目录,`pinshuo theme list --json` 列出 5 套内置加 100 套自定义、没有跳过的文件,`pinshuo config set candidate-theme wechat` 被接受。没验证:在真实的候选卡片和设置面板里看效果。
