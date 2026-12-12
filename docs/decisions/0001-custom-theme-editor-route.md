# 0001 自定义主题编辑器:路由、脚本范围与上游能力

- 状态:已接受,实现中(设备测试未完成)
- 日期:2026-12-11
- 对应变更:`openspec/changes/self-hosted-custom-theme-editor/`(位于 pinshuo-mono 根仓库)
- 本记录先于编辑器实现写成。其中的每一项结论都带来源:上游文件与版本/提交,或真实设备。没有来源的项标为"未验证",对应的键不生成。

## 1. 约束(任务 1.1)

依据本仓库的 `DESIGN.md` 和 `AGENTS.md`。

**DESIGN.md 的令牌与规则**(编辑器只能通过 `site/src/styles/editor.css` 引入这些令牌,不改全站样式):

- 颜色:`ground` / `ground-dark`、`drawer-bg` / `drawer-bg-dark`、`ink` / `ink-dark`、`mute`、`line`、`brass` / `brass-dark`、`on-brass`。品牌色只有 brass。
- 字体:`display`、`body`、`label` 用 Hanken Grotesk 加中文回退;`slip-cjk` 用宋体系;`mono` 用 Azeret Mono。
- 圆角:`face` 6px,`slip` 2px,`finder-field` / `tray` 10px,`chip` 为 999px 胶囊。
- 间距:`2xs` 4px、`xs` 8px、`sm` 12px、`md` 16px、`lg` 22px、`xl` 56px。
- **The One Drawer Rule**:主题色只出现在它自己的抽屉、候选窗、样张或详情里;页面的底、细线和文字永远不用主题色。
- **The Brass Only Rule**:brass 是唯一的界面强调色,只表示状态(链接、焦点、按下、详情里的主按钮)。
- **The One-Elevation Rule**:只有详情弹层(tray)有阴影,其余元素只用细线。

**AGENTS.md 的脚本规则**:

- `/<locale>/` 页面只允许 `public/mode.js` 与 `src/scripts/finder.ts` 两个站内外部脚本,加 hagi Light 的页脚模块;不允许其他内联脚本、第三方脚本和统计脚本。
- `scripts/verify-site.mjs` 负责执行这条规则。编辑器必须在它自己的范围里检查,不能放宽 `/<locale>/` 的规则。
- 生成的产物(`weasel/`、`squirrel/`、`fcitx5/`、`site/src/data/themes.json`)只由脚本生成,不手改。

## 2. 路由与脚本范围(任务 1.4 的决定 D1–D3)

- **路由**:编辑器放在 `/editor/<locale>/`,不放在 `/<locale>/editor/`。理由:后者要么放宽 `/<locale>/` 的规则,要么在严格范围里加例外,一旦例外写错,所有语言页都会被放宽。
- **verify-site.mjs 的两个命名范围**:
  - `locale-pages`:规则不变,仍然只允许 `mode.js` 和 `finder.ts`,不允许内联脚本、第三方脚本和编辑器产物。
  - `editor-pages`:只允许本次构建为编辑器入口产出的站内脚本(`_astro/` 下带哈希的文件)、`/mode.js`,以及下面 §3 验证到的两个 Astro 内联引导脚本(按 SHA-256 精确匹配)。2026-12-11 起编辑器页也带 hagi Light 的统计和同意弹窗(与语言页相同),所以 hagi Light 的统计数据块(`type="application/json"`)也放行,并要求同意弹窗存在。其余一律失败:第三方脚本、其他统计脚本、未列出的内联脚本。
  - 编辑器产物被 `/<locale>/` 页面引用时,`locale-pages` 失败。
- **island 的水合方式**:`client:only="react"`。编辑器的状态全部来自浏览器(颜色、localStorage),服务端渲染没有用处,而且会和 localStorage 的状态不一致。页面上是一个静态外壳加一条本地化的 `<noscript>` 提示。
- **共享源位置**:`shared/theme-rules.json`,放在仓库根下。Python 从仓库根读取;站点通过相对路径读取(这一点在 2.1 和 3.2 里用构建结果确认)。

## 3. Astro 内联引导脚本(任务 1.2,D2)

**结论:会生成内联引导脚本。** 因此 `editor-pages` 范围按哈希精确放行这两个脚本,不放行其他内联脚本。

探针方法:在 `$HOME/.claude-tmp/scratch-theme-facts/island-probe`(仓库之外的临时项目)里建一个最小 Astro 项目,版本与站点一致:

- `astro@7.5.0`(站点当前的 Astro 版本,见 `site/package.json` 与 `node_modules`);
- `@astrojs/react@7.1.10`、`react@19.3.1`、`react-dom@19.3.1`、`oxc-transform-react` 在 `>=0.145.0 <0.157.0`(`@astrojs/react` 7.1.10 的 peerDependencies 要求);
- `output: 'static'`,一个页面带 `<Island client:only="react" />`,另一个页面不带任何 island。

结果:

| 页面 | 内联脚本数 | 内容 | SHA-256(base64) |
| --- | --- | --- | --- |
| 带 `client:only="react"` 的页面 | 2 | Astro `only` 引导函数,135 字符 | `Y8t0ntteBwH+PqGKUyjWW3CAk+BNJKSoQc0xZ68FjhM=` |
| 带 `client:only="react"` 的页面 | 2 | island 运行时,4917 字符 | `xKBggZ2csD5Lp4tQr9izOLUTCZc1Nf4gged/rUHQ2+Y=` |
| 不带 island 的页面 | 0 | — | — |

- 清空 `dist/` 后重新构建,哈希不变;`client:load` 也会生成同样的两个脚本。
- 两个脚本都没有 `src` 和属性。
- 脚本内容随 Astro 与 `@astrojs/react` 版本变化。升级其中任何一个后,`editor-pages` 检查会失败,那时要人工确认新内容并更新本记录中的哈希。

## 4. 上游能力(任务 1.3,D7)

查证方法:`gh search code` 搜索 `rime/weasel` 与 `rime/squirrel`,再用 `gh api` 读取各仓库的 `CHANGELOG.md` 和源码。查证时间 2026-12-11,版本以各仓库最新发布版与默认分支提交为准。

| 能力 | 结论 | 来源 | 版本 |
| --- | --- | --- | --- |
| Weasel `style/color_scheme_dark` | **已验证支持** | `rime/weasel` `include/WeaselStyleKeys.h` 第 110 行(默认分支提交 `78ca35b`);`CHANGELOG.md` 第 229 行,位于 0.16.0 小节(第 192 行起) | 0.16.0(2024-05-14)起;要求 Windows 10 1809 或更新版本 |
| Weasel 颜色的透明通道 `0xaabbggrr` | **已验证支持** | `CHANGELOG.md` 第 317 行,位于 0.15.0 小节(第 302 行起);`include/WeaselStyleColor.h` 第 70、91 行(提交 `78ca35b`) | 0.15.0(2023-06-06)起 |
| Squirrel `style/color_scheme_dark` | **已验证支持** | `rime/squirrel` `sources/SquirrelTheme.swift` 第 241 行(提交 `5304e30`);`CHANGELOG.md` 第 89 行修复了"未设 `color_scheme_dark` 时暗色不生效" | 1.0.2 起的修复说明;具体引入版本未查证 |
| Squirrel `style/alpha`(整体透明度,0 为完全隐藏) | **已验证支持** | `sources/SquirrelTheme.swift` 第 221 行(提交 `5304e30`);`CHANGELOG.md` 第 177、206 行 | 0.18 起 |
| Squirrel 颜色的透明通道 `0xaabbggrr` | **在 HEAD 已验证,版本未查证** | `sources/SquirrelConfig.swift` 第 124–125 行(提交 `5304e30`) | 引入版本未查证;不写进任何导出的版本范围,直到查到为止 |
| Squirrel `style/translucency` | **已验证支持** | `sources/SquirrelTheme.swift` 第 213、270 行(提交 `5304e30`) | 与 `alpha` 不同:它只控制半透明效果 |
| Weasel 背景图片键 | **未验证** | 对 `rime/weasel` 搜索 `background_image`、`back_image`、`background`、`image`,没有找到候选窗背景图的样式键(只有图标加载代码,`LoadImageW` 用于语言栏图标) | — |
| Squirrel 背景图片键 | **未验证** | 对 `rime/squirrel` 搜索 `background_image`、`back_image`、`image`,没有找到样式键 | — |

**对产物的影响:**

- 背景图片:未验证,任何导出都不生成图片键,也不生成图片文件。
- Weasel `color_scheme_dark`:已验证,但**本变更默认不生成**,以保证 100 套现有主题的产物字节不变。是否在编辑器里提供由任务 2.4 决定,结果再回填本记录。这是一个需要用户确认的设计选择。
- 透明度颜色:Weasel 与 Squirrel 的版本范围已确定后,才在预设中使用;本记录在 2.3–2.4 完成时更新版本范围。Squirrel 颜色透明通道的引入版本仍未查证,在查证前不写进导出。
- 设备验证(见 §5)可能修改上述结论,届时以设备结果为准并更新本表。

## 5. 设备测试结果(任务 6.3–6.5 填写)

| 平台 | 版本 | 导出文件 | 结果 | 状态 |
| --- | --- | --- | --- | --- |
| Weasel(Windows) | 未测试 | — | — | 未测试:需要 Windows 实机 |
| Squirrel(macOS) | 未测试 | — | — | 未测试:需要 macOS 实机 |
| fcitx5(Linux) | 未测试 | — | — | 未测试:需要 Linux 实机 |

未测试时,本变更不宣称验收通过。

## 6. 决定汇总

1. 编辑器路由为 `/editor/<locale>/`,脚本范围为 `editor-pages`,与 `locale-pages` 分开检查(§2)。
2. Astro island 会生成两个内联引导脚本,`editor-pages` 按 §3 的哈希精确放行(§3)。
3. 水合方式为 `client:only="react"`(§2)。
4. 共享源为 `shared/theme-rules.json`(§2)。
5. Weasel `color_scheme_dark` 已验证但默认不生成,需用户确认(§4)。
6. 背景图片未验证,不生成(§4)。
7. 设备测试未完成,本变更不宣称验收通过(§5)。
8. 设计缺口待用户决定(§7)。

## 7. 实现记录(任务 4.5、5.1–5.4、5.7、5.8、6.1、6.2、7.1–7.3)

### 7.1 版面检查(任务 6.2)

- 命令:`pnpm run build`,然后 `node scripts/layout-check.mjs`(设置 `PLAYWRIGHT_CORE_ENTRY` 与 `CHROME_PATH`)。
- 范围:十种语言 × 宽度 320、768、1024、1280 × 两个状态(初始状态;`#light-accent` 填入不合法颜色后的错误状态)。每个页面状态检查横向溢出、超出右边界的控件、文字宽于容器、按钮文字高于按钮,并收集页面运行时错误。
- 结果:`layout check passed: 40 page states (10 locales × 4 widths × 2 states)`,问题数 0。
- 日志:`/home/newbe36524/.claude-tmp/scratch-theme-facts/layout-final2.log`。
- 过程中发现并修复的问题:站点没有 preflight,`w-full` 加 `px-4` 使主区横向溢出 32px;在 `editor.css` 中对编辑器范围设置 `box-sizing: border-box`。另外调整了栅格的 `minmax(0,1fr)`、预览的 `auto-fit` 栅格、路径的 `break-all`,并给对比度表加了横向滚动容器。

### 7.2 网络检查(任务 5.8、4.5,已撤销)

原先的要求是编辑器"零网络调用":`App.test.tsx` 在 jsdom 里监视 `fetch`、`WebSocket`、`EventSource`、`sendBeacon`、`XMLHttpRequest`,`static-output` 测试扫描编辑器源码里的网络 API。2026-12-11 按用户决定撤销,理由:编辑器页要和语言页一样带 hagi Light 的统计与同意弹窗,统计本身就是网络请求,这条要求不合理。已删除上述测试与 `networkProblems` 检查。保留的只有 `static-output` 里的"无服务端产物":没有适配器、没有服务端端点、没有请求时代码。编辑器本身仍不上传主题数据,但这不再由测试强制。

### 7.3 下载文件名(决定 f)

- 导出的五个文件:`weasel`、`squirrel`、`fcitx5Light`、`fcitx5Dark`、`source`。亮色与暗色的 fcitx5 文件使用不同的文件名,从文件名就能看出它属于哪个目录。
- "全部下载"按 300 ms 间隔依次触发五次下载,不打包成压缩文件。

### 7.4 测试与校验结果

| 检查 | 结果 |
| --- | --- |
| `pnpm run typecheck`、`astro check` | 通过,0 错误 |
| `pnpm test`(node 34 项 + vitest 53 项) | 通过 |
| `pnpm run verify`(10 个语言页、10 个编辑器页、100 套主题、built-checks 4/4) | 通过 |
| `pnpm run check:registry` | 通过 |
| `python3 scripts/check.py`(在主题仓库根) | 通过 |
| Python unittest(28 项) | 通过 |
| `hagi18n audit`、`hagi18n doctor`(从 `repos/hagi18n` 源码构建运行) | 通过,附带带理由的 allowlist |
| 锁定依赖安装(`--frozen-lockfile`)、`deploy:payload` | 通过 |

### 7.5 无法在本机运行的 CI 步骤(任务 7.3)

- `warm-deployment-domains`:需要在线域名。
- peaceiris gh-pages 发布。
- Cloudflare Workers 部署。
- GitHub artifact 上传与下载。

以上步骤没有在本机执行,因此没有结果。

### 7.6 偏差与设计缺口

- **偏差 (d)**:任务 5.5 要求扩展现有的 CSS 预览组件。编辑器的预览以 React 组件实现(`CandidateWindow.tsx`、`PreviewPanel.tsx`),没有扩展原有组件。因此 5.5 保持未勾选。
- **偏差 (e)**:待确认。(摘要中只记下了编号,原文未能从会话记录中恢复,需要补写。)
- **缺口 (a)**:规范要求 Weasel 与 Squirrel 的产物包含字体栈,但六组预设目录里没有字体组,规范中也写明目录恰好有六组。任务 5.6 因此暂缓,不自行增加第七组。
- **缺口 (b)**:已解决(2026-12-11)。编辑器页带统计和同意弹窗,"页面无统计脚本"和零网络要求都已撤销,见 §3 与 §7.2。
- **缺口 (c)**:Weasel `color_scheme_dark` 已验证支持,但默认不生成(见 §4 与决定 5)。是否在编辑器中提供需要用户决定。
- **缺口 (f)**:下载文件名的处理见 7.3。

### 7.7 未完成的任务

- 5.5、5.6:见 7.6。
- 6.3、6.4、6.5:需要 Windows、macOS 和 Linux 实机,本机无法完成。
- 6.6:依赖设备测试结果。
- §5 的设备表保持"未测试"。

### 7.8 本阶段之外的事项

本阶段未执行归档、同步到 `openspec/specs/`、提交、推送、创建 PR 或发布。
