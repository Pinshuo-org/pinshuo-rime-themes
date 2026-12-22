# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro 静态站(`site/`),10 种语言各一个 `/<locale>/` 路由(入口 `en-US`),根路径是哈基 light 的开屏跳转页;发布到 `gh-pages` 后由 Cloudflare Worker 提供,域名 `rime-themes.hagicode.com`。

## Users

主要访客:已经在用或准备用 Rime(万象等方案)的中文用户,在 Windows(小狼毫)、macOS(鼠须管)或 Linux(fcitx5-rime)上想给候选窗换一套好看、好读的配色。他们的路径是:按颜色和明暗挑,看预览,下载,按平台装进配置。次要访客:想提交新主题的作者(见 `AGENTS.md` 的约定)。

## Product Purpose

给 Rime 候选窗提供公开、可直接安装的主题,三个平台同一份源、深浅成对。展示站让人在很多套主题里快速找到合意的一套并装上。成功 = 访客在一两分钟内找到并下载一套,且装得上。

## Positioning

一份与平台无关的源(`themes/<id>/theme.yaml`:三个基色,深浅各一组)生成三个平台的产物,每套的对比度都在产物里实测达标(文字对底色至少 7)。配色与拼说(Pinshuo)自己的候选卡片一致,每套另有一个拼说主题文件 `pinshuo/<id>.json`,拼说用户可以直接装。

## Operating Context

访客常在装输入法或改 `weasel.custom.yaml` / `squirrel.custom.yaml` / fcitx5 `classicui.conf` 的过程中打开本站,旁边开着编辑器。预览是按配色画的候选窗示意,不是真实输入法截图,页面必须如实说明。

## Capabilities and Constraints

- 主题数据只来自 `site/src/data/themes.json`(由 `scripts/generate.py` 生成,不手改)。
- 站点需要承载 100 套以上主题并支持搜索与筛选;现有 100 套真实主题,之后继续通过源文件增加,不提交合成的假主题。
- 站点原承诺零 JavaScript、零统计。已确认的改动:允许加一个自家的小脚本做搜索、筛选、详情(站点按开启脚本设计:下载链接在详情里,不再放在每个抽屉上)。统计改为默认开启:PostHog、Google Analytics 和 51LA(hagi Light 的共享默认 ID),都受同一个严格的事先同意弹窗控制(访客同意前不加载)。除此之外仍不得有其他统计、追踪或第三方脚本。
- 站点不使用图片:候选窗用 CSS 按主题配色实时画,没有预览图文件和图片存储。
- 域名、项目链接只写在 `site/site.config.mjs`。
- 页面语言:哈基 light 站点的 10 种语言(`en-US`、`zh-CN`、`zh-Hant`、`ja-JP`、`ko-KR`、`de-DE`、`fr-FR`、`es-ES`、`pt-BR`、`ru-RU`),文案一一对应,以 `en-US` 为基准。

## Brand Commitments

名称"拼说 Rime 主题 / Pinshuo Rime Themes",组织 Pinshuo-org,Apache-2.0。共用 HagiCode 页脚(`@hagicode/hagilight`)。

## Evidence on Hand

100 套真实主题及其颜色、对比度、下载文件路径(都在 `site/src/data/themes.json`)。没有用户数、下载量、评价等数据,不得编造。真实输入法里加载产物的验证还没做,页面不得声称已验证。

## Product Principles

1. 找到比逛完重要:很多套主题时,搜索和筛选是主路径,不是附属功能。
2. 预览如实:示意就写示意,颜色与产物里写进去的一致。
3. 先能看见再细看:每一套都能在墙上找到,点开详情即可下载。
4. 一份源、三个平台,安装路径写清楚,不夸大已验证的范围。

## Accessibility & Inclusion

文字对底色对比度达到各主题自身的标准(正文至少 7,次要信息至少 4.5);搜索与筛选全键盘可用,结果数用 `aria-live` 通报,尊重 `prefers-reduced-motion` 与 `prefers-color-scheme`;中英文版本同等完整。
