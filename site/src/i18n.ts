export type Locale = "zh-CN" | "en-US"

export const LOCALES: readonly Locale[] = ["zh-CN", "en-US"]
export const DEFAULT_LOCALE: Locale = "zh-CN"

// Route of the home page in each language. The default language has no prefix.
export const homePath = (locale: Locale) => (locale === DEFAULT_LOCALE ? "/" : "/en/")

export interface Messages {
  lang: string
  siteTitle: string
  siteDescription: string
  nav: { themes: string; install: string; docs: string; source: string; language: string; otherLocaleLabel: string }
  hero: { eyebrow: string; title: string; lead: string; platforms: { name: string; frontend: string }[]; cta: string }
  themes: {
    title: string
    lead: string
    previewNote: string
    light: string
    dark: string
    noPreview: string
    swatches: string
    contrast: (lightText: string, darkText: string, lightHl: string, darkHl: string) => string
    download: string
    windows: string
    macos: string
    linuxLight: string
    linuxDark: string
  }
  install: {
    title: string
    lead: string
    unverified: string
    steps: { platform: string; frontend: string; items: string[] }[]
  }
  footer: { license: string; org: string; issues: string }
}

export const MESSAGES: Record<Locale, Messages> = {
  "zh-CN": {
    lang: "zh-CN",
    siteTitle: "拼说 Rime 主题",
    siteDescription: "拼说的公开 Rime 主题:五套候选窗配色,浅色深色成对,Windows、macOS、Linux 直接安装。",
    nav: { themes: "主题", install: "安装", docs: "文档", source: "源码", language: "语言", otherLocaleLabel: "English" },
    hero: {
      eyebrow: "Pinshuo · Rime Themes",
      title: "给 Rime 候选窗换身衣服",
      lead: "五套主题,每套都有浅色和深色。配色与拼说自己的候选卡片一致,文字对底色的对比度至少 7。主题只管候选窗外观,不带方案、词库和输入逻辑。",
      platforms: [
        { name: "Windows", frontend: "小狼毫 Weasel" },
        { name: "macOS", frontend: "鼠须管 Squirrel" },
        { name: "Linux", frontend: "fcitx5-rime" },
      ],
      cta: "看看五套主题",
    },
    themes: {
      title: "五套主题",
      lead: "每套主题成对提供浅色和深色,换明暗不用换主题。",
      previewNote: "预览图按主题的实际配色绘制,是候选窗的示意,不是真实输入法的截图。",
      light: "浅色",
      dark: "深色",
      noPreview: "预览图暂未发布,下方色板是实际写进主题的颜色。",
      swatches: "色板:底色、高亮底、强调色、文字",
      contrast: (lt, dt, lh, dh) => `文字对比度:浅色 ${lt}、深色 ${dt};高亮文字:浅色 ${lh}、深色 ${dh}`,
      download: "下载",
      windows: "Windows 小狼毫",
      macos: "macOS 鼠须管",
      linuxLight: "Linux 浅色",
      linuxDark: "Linux 深色",
    },
    install: {
      title: "安装",
      lead: "把 <id> 换成主题的英文名,例如 dai。",
      unverified: "产物还没有在真实的前端里加载验证过。装完如果不生效,请开一个 issue。",
      steps: [
        {
          platform: "Windows",
          frontend: "小狼毫",
          items: [
            "把 weasel/<id>.yaml 里 patch: 下面的内容并进 weasel.custom.yaml。",
            "重新部署。默认用浅色。",
            "要深色,把 style/color_scheme 改成 pinshuo_<id>_dark。",
          ],
        },
        {
          platform: "macOS",
          frontend: "鼠须管",
          items: ["把 squirrel/<id>.yaml 里 patch: 下面的内容并进 squirrel.custom.yaml。", "重新部署。浅色和深色跟随系统。"],
        },
        {
          platform: "Linux",
          frontend: "fcitx5-rime",
          items: [
            "把 fcitx5/pinshuo-<id>-light(或 -dark)整个目录复制到 ~/.local/share/fcitx5/themes/。",
            "在 ~/.config/fcitx5/conf/classicui.conf 里设 Theme=pinshuo-<id>-light。",
            "重启 fcitx5。",
          ],
        },
      ],
    },
    footer: { license: "Apache-2.0 许可", org: "Pinshuo-org", issues: "反馈问题" },
  },
  "en-US": {
    lang: "en-US",
    siteTitle: "Pinshuo Rime Themes",
    siteDescription: "Public Rime themes from Pinshuo: five candidate-window colour sets, each in light and dark, ready to install on Windows, macOS and Linux.",
    nav: { themes: "Themes", install: "Install", docs: "Docs", source: "Source", language: "Language", otherLocaleLabel: "简体中文" },
    hero: {
      eyebrow: "Pinshuo · Rime Themes",
      title: "Dress up the Rime candidate window",
      lead: "Five themes, each in light and dark. The colours match Pinshuo's own candidate card, and text contrast against the background is at least 7. A theme only styles the candidate window: no schema, dictionary or input logic.",
      platforms: [
        { name: "Windows", frontend: "Weasel" },
        { name: "macOS", frontend: "Squirrel" },
        { name: "Linux", frontend: "fcitx5-rime" },
      ],
      cta: "See the five themes",
    },
    themes: {
      title: "Five themes",
      lead: "Every theme ships a light and a dark version, so switching between them does not mean switching themes.",
      previewNote: "Previews are drawn from each theme's real colours. They illustrate the candidate window and are not screenshots of a real input method.",
      light: "Light",
      dark: "Dark",
      noPreview: "The preview is not published yet. The swatches below are the colours the theme really uses.",
      swatches: "Swatches: surface, highlight, accent, text",
      contrast: (lt, dt, lh, dh) => `Text contrast: light ${lt}, dark ${dt}. Highlighted text: light ${lh}, dark ${dh}`,
      download: "Download",
      windows: "Windows Weasel",
      macos: "macOS Squirrel",
      linuxLight: "Linux light",
      linuxDark: "Linux dark",
    },
    install: {
      title: "Install",
      lead: "Replace <id> with the theme's English name, for example dai.",
      unverified: "The files have not been loaded in a real front end yet. If a theme does not take effect after you install it, please open an issue.",
      steps: [
        {
          platform: "Windows",
          frontend: "Weasel",
          items: [
            "Merge what is under patch: in weasel/<id>.yaml into weasel.custom.yaml.",
            "Redeploy. The light scheme is the default.",
            "For dark, change style/color_scheme to pinshuo_<id>_dark.",
          ],
        },
        {
          platform: "macOS",
          frontend: "Squirrel",
          items: ["Merge what is under patch: in squirrel/<id>.yaml into squirrel.custom.yaml.", "Redeploy. Light and dark follow the system."],
        },
        {
          platform: "Linux",
          frontend: "fcitx5-rime",
          items: [
            "Copy the whole fcitx5/pinshuo-<id>-light (or -dark) folder into ~/.local/share/fcitx5/themes/.",
            "Set Theme=pinshuo-<id>-light in ~/.config/fcitx5/conf/classicui.conf.",
            "Restart fcitx5.",
          ],
        },
      ],
    },
    footer: { license: "Apache-2.0 licensed", org: "Pinshuo-org", issues: "Report an issue" },
  },
}
