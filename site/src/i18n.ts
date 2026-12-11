export type Locale = "zh-CN" | "en-US"

export const LOCALES: readonly Locale[] = ["zh-CN", "en-US"]
export const DEFAULT_LOCALE: Locale = "zh-CN"

// Route of the home page in each language. The default language has no prefix.
export const homePath = (locale: Locale) => (locale === DEFAULT_LOCALE ? "/" : "/en/")

export interface Messages {
  lang: string
  siteTitle: string
  siteDescription: (count: number) => string
  nav: { themes: string; install: string; docs: string; source: string; language: string; otherLocaleLabel: string }
  hero: { title: string; lead: (count: number) => string }
  finder: {
    label: string
    placeholder: string
    clear: string
    pickColor: string
    hueGroup: string
    allHues: string
    hues: Record<string, string>
    sort: string
    sorts: { hue: string; name: string; contrast: string }
    appearance: string
    light: string
    dark: string
    shownAll: string
    shownSome: string
    byColor: string
    emptyTitle: string
    emptyHint: string
    reset: string
  }
  wall: { label: string; add: string; addHint: string; open: string; contrast: string; contrastShort: string; downloads: string }
  detail: {
    close: string
    prev: string
    next: string
    previewNote: string
    roles: string
    copy: string
    copied: string
    textContrast: string
    highlightContrast: string
    candidates: string[]
    comments: string[]
    roleNames: Record<string, string>
    download: string
    windows: string
    macos: string
    linuxLight: string
    linuxDark: string
    installTitle: string
    shareLink: string
  }
  install: {
    title: string
    lead: string
    unverified: string
    steps: { platform: string; frontend: string; items: string[] }[]
  }
  footer: { license: string; org: string; issues: string }
}

// Fills {placeholders} in a message template. The same templates reach the browser script as data attributes.
export const fmt = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/gu, (_, key: string) => String(values[key] ?? ""))

export const MESSAGES: Record<Locale, Messages> = {
  "zh-CN": {
    lang: "zh-CN",
    siteTitle: "拼说 Rime 主题",
    siteDescription: (n) => `拼说的公开 Rime 主题:${n} 套候选窗配色,浅色深色成对,可按名字、色系或色号搜索,Windows、macOS、Linux 直接安装。`,
    nav: { themes: "主题", install: "安装", docs: "文档", source: "源码", language: "语言", otherLocaleLabel: "English" },
    hero: {
      title: "给 Rime 候选窗挑一套配色",
      lead: (n) => `${n} 套候选窗主题,浅深成对,适用小狼毫、鼠须管、fcitx5。按名字、色系或色号找,拉开抽屉看。`,
    },
    finder: {
      label: "搜索主题",
      placeholder: "名字、色系或 #色号",
      clear: "清除搜索",
      pickColor: "用取色器按颜色找",
      hueGroup: "按色系筛选",
      allHues: "全部",
      hues: { red: "红", orange: "橙", yellow: "黄", green: "绿", teal: "青", blue: "蓝", purple: "紫", pink: "粉", neutral: "灰" },
      sort: "排序",
      sorts: { hue: "色相", name: "名称", contrast: "对比度" },
      appearance: "候选窗明暗",
      light: "浅色",
      dark: "深色",
      shownAll: "共 {b} 套主题",
      shownSome: "显示 {a} / {b} 套",
      byColor: "按与 {hex} 的接近程度排序",
      emptyTitle: "没有找到“{q}”",
      emptyHint: "试试主题的中文名或英文 id,色系(青、蓝、红……),或者 # 开头的色号,例如 #0e7d73。",
      reset: "清除筛选",
    },
    wall: {
      label: "主题墙",
      add: "再添一格",
      addHint: "新增一套主题:只写一份 theme.yaml,三个平台的文件和这面墙都会自动生成。",
      open: "拉开 {name}",
      contrast: "文字对比度 {r}",
      contrastShort: "对比度",
      downloads: "下载 {name}",
    },
    detail: {
      close: "关上抽屉",
      prev: "上一套",
      next: "下一套",
      previewNote: "候选窗按主题的实际配色绘制,是示意,不是真实输入法的截图。",
      roles: "写进主题的颜色",
      copy: "复制",
      copied: "已复制",
      textContrast: "文字对比度",
      highlightContrast: "高亮文字对比度",
      candidates: ["拼说", "品说", "拼书", "频说", "贫说"],
      comments: ["pīn shuō", "", "", "", ""],
      roleNames: { surface: "底色", text: "文字", mute: "次要文字", accent: "强调色", hl: "高亮底", hlText: "高亮文字", hlMute: "高亮注释", border: "边框", label: "序号" },
      download: "下载",
      windows: "Windows 小狼毫",
      macos: "macOS 鼠须管",
      linuxLight: "Linux 浅色",
      linuxDark: "Linux 深色",
      installTitle: "怎么装",
      shareLink: "复制这一套的链接",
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
    siteDescription: (n) => `Public Rime themes from Pinshuo: ${n} candidate-window colour sets in light and dark pairs. Search by name, colour family or hex, then install on Windows, macOS or Linux.`,
    nav: { themes: "Themes", install: "Install", docs: "Docs", source: "Source", language: "Language", otherLocaleLabel: "简体中文" },
    hero: {
      title: "Pick a colour set for the Rime candidate window",
      lead: (n) => `${n} candidate-window themes in light and dark pairs, for Weasel, Squirrel and fcitx5. Find one by name, colour family or hex, then pull its drawer open.`,
    },
    finder: {
      label: "Search themes",
      placeholder: "Name, colour or #hex",
      clear: "Clear search",
      pickColor: "Find by picking a colour",
      hueGroup: "Filter by colour family",
      allHues: "All",
      hues: { red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", teal: "Teal", blue: "Blue", purple: "Purple", pink: "Pink", neutral: "Grey" },
      sort: "Sort",
      sorts: { hue: "Hue", name: "Name", contrast: "Contrast" },
      appearance: "Candidate window appearance",
      light: "Light",
      dark: "Dark",
      shownAll: "{b} themes",
      shownSome: "Showing {a} of {b}",
      byColor: "Sorted by closeness to {hex}",
      emptyTitle: "Nothing matches “{q}”",
      emptyHint: "Try a theme's name or id, a colour family (teal, blue, red…), or a hex colour that starts with #.",
      reset: "Clear filters",
    },
    wall: {
      label: "Theme wall",
      add: "One more slot",
      addHint: "Add a theme by writing one theme.yaml. The files for all three platforms and this wall are generated from it.",
      open: "Pull open {name}",
      contrast: "Text contrast {r}",
      contrastShort: "Contrast",
      downloads: "Download {name}",
    },
    detail: {
      close: "Close the drawer",
      prev: "Previous theme",
      next: "Next theme",
      previewNote: "The window is drawn from the theme's real colours. It is an illustration, not a screenshot of a real input method.",
      roles: "Colours written into the theme",
      copy: "Copy",
      copied: "Copied",
      textContrast: "Text contrast",
      highlightContrast: "Highlighted text contrast",
      candidates: ["拼说", "品说", "拼书", "频说", "贫说"],
      comments: ["pīn shuō", "", "", "", ""],
      roleNames: { surface: "Surface", text: "Text", mute: "Secondary text", accent: "Accent", hl: "Highlight", hlText: "Highlight text", hlMute: "Highlight hint", border: "Border", label: "Index" },
      download: "Download",
      windows: "Windows Weasel",
      macos: "macOS Squirrel",
      linuxLight: "Linux light",
      linuxDark: "Linux dark",
      installTitle: "How to install",
      shareLink: "Copy link to this theme",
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
