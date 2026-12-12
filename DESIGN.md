---
name: Pinshuo Rime Themes
description: Apothecary-cabinet showcase of Rime candidate-window colour themes, one drawer per theme, in Chinese and English
colors:
  ground: "#ece4d4"
  ground-dark: "#17130f"
  drawer-bg: "#f6f0e3"
  drawer-bg-dark: "#211b15"
  line: "#cfc4ae"
  line-dark: "#3a3027"
  ink: "#1f1a14"
  ink-dark: "#efe6d4"
  mute: "#5e5546"
  mute-dark: "#a99d88"
  brass: "#7a5a12"
  brass-dark: "#d3ad5c"
  on-brass: "#fbf5e6"
  on-brass-dark: "#17130f"
  paper: "#efe6cf"
  paper-ink: "#1f1a14"
  hue-red: "#c4443a"
  hue-orange: "#d9822b"
  hue-yellow: "#d4b02e"
  hue-green: "#5f9a47"
  hue-teal: "#2a9d94"
  hue-blue: "#3f6fcf"
  hue-purple: "#8b5cc6"
  hue-pink: "#d65c92"
  hue-neutral: "#8b8b8b"
typography:
  display:
    fontFamily: "\"Hanken Grotesk\", system-ui, \"PingFang SC\", \"Noto Sans SC\", \"Microsoft YaHei\", sans-serif"
    fontSize: "clamp(1.7rem, 1.2rem + 1.8vw, 2.5rem)"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "\"Hanken Grotesk\", system-ui, \"PingFang SC\", \"Noto Sans SC\", \"Microsoft YaHei\", sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "\"Hanken Grotesk\", system-ui, \"PingFang SC\", \"Noto Sans SC\", \"Microsoft YaHei\", sans-serif"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.4
  slip-cjk:
    fontFamily: "\"Songti SC\", STSong, \"Noto Serif CJK SC\", \"Source Han Serif SC\", SimSun, serif"
    fontSize: "1.15rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.12em"
  mono:
    fontFamily: "\"Azeret Mono\", ui-monospace, \"SF Mono\", Consolas, monospace"
    fontSize: "0.72rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  slip: "2px"
  tick: "3px"
  kbd: "4px"
  face: "6px"
  md: "8px"
  lg: "10px"
  pill: "999px"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "22px"
  xl: "56px"
components:
  drawer:
    backgroundColor: "{colors.drawer-bg}"
    rounded: "0"
    padding: "20px 14px 10px"
  slip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.slip}"
  face:
    rounded: "{rounded.face}"
    padding: "9px 8px"
  finder-field:
    backgroundColor: "{colors.drawer-bg}"
    rounded: "{rounded.lg}"
    height: "46px"
  chip:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "34px"
    padding: "0 12px 0 9px"
  chip-pressed:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.on-brass}"
    rounded: "{rounded.pill}"
  swap:
    rounded: "{rounded.md}"
    height: "32px"
  button:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "34px"
    padding: "0 14px"
  tray:
    backgroundColor: "{colors.drawer-bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    width: "min(980px, 100% - 24px)"
  specimen:
    rounded: "{rounded.lg}"
    padding: "18px 20px"
  install-card:
    backgroundColor: "{colors.drawer-bg}"
    rounded: "{rounded.md}"
    padding: "16px 18px"
---

# Design System: Pinshuo Rime Themes

## Overview

**Creative North Star: "The Apothecary Cabinet"**

The home page is a Chinese apothecary cabinet. Every Rime colour theme is one labelled drawer, and a visitor finds a theme by narrowing the wall, not by reading a list. The chrome is deliberately quiet: lacquer-dark or paper-pale ground, hairlines, ink, and a single brass accent. Apart from brass and the hue dots, the colour on the page sits inside the drawers, because each drawer shows its own theme's real candidate window drawn from that theme's data.

The ground and the labels swap together between light and dark through `light-dark()`. Structure stays the same in both modes; only the colourway changes. This is a showcase, so density is high and motion is short. The wall leads and the interface recedes.

Key Characteristics:
- Drawers carry the colour; the chrome stays neutral and brass.
- Paper slips keep one colour in both modes, so the theme names read the same on either ground.
- Static HTML first. A small first-party script adds the finder and the tray, and the tray holds the download links; the drawers themselves carry no download row.
- Previews are CSS drawings of candidate windows, labelled as drawings on the page.

## Colors

Chrome colours are two-mode pairs. The base name is the light value and `-dark` is its sibling; the page resolves each pair with `light-dark()` on `:root`, switched by the `data-mode` attribute or by the system setting.

### Primary
- **Brass Ochre** (#7a5a12 light / #d3ad5c dark): the only chrome accent. It marks links, the focus ring, the pressed chip and swap segment, the solid tray button, and hover on the take-away links. It is never a large surface.
- **On Brass** (#fbf5e6 light / #17130f dark): text on a brass fill.

### Neutral
- **Lacquer Ground** (#ece4d4 light / #17130f dark): page background and the sticky finder bar.
- **Drawer Lacquer** (#f6f0e3 light / #211b15 dark): drawer faces, the search field, the tray and install cards.
- **Hairline** (#cfc4ae light / #3a3027 dark): borders, dividers and the drawer's bottom rule.
- **Ink** (#1f1a14 light / #efe6d4 dark): body text and headings.
- **Muted Ink** (#5e5546 light / #a99d88 dark): secondary text, placeholders, counts, meta.

### Paper Slip
- **Rice Paper** (#efe6cf, both modes): the slip behind each drawer's name. It does not swap.
- **Slip Ink** (#1f1a14, both modes): the name on the slip.

### Hue Families
- **Hue dots** (red #c4443a, orange #d9822b, yellow #d4b02e, green #5f9a47, teal #2a9d94, blue #3f6fcf, purple #8b5cc6, pink #d65c92, neutral #8b8b8b): used only as the dot inside a colour-family chip. They do not tint drawers.

### Theme Colours (data, per drawer)
- Each theme supplies nine roles for each mode: surface, text, mute, accent, label, highlight, highlight text, highlight mute and border. They are set as inline custom properties on the drawer (`--ls`, `--ds`, and so on) and read through `light-dark()`. These are not chrome tokens and are not listed above.

Measured on the built colours (WCAG relative luminance): ink on drawer lacquer 15.2:1 light and 13.8:1 dark; muted ink on drawer lacquer 6.5:1 light and 6.4:1 dark; brass on lacquer ground 5.0:1 light and 8.7:1 dark. The light-mode brass text and the light pressed-chip text (On Brass on Brass, 5.9:1) sit below the 7:1 body-text target that the site's own AGENTS.md sets. They are recorded here as measured, not as a standard.

### Named Rules
**The One Drawer Rule.** Theme colour appears only inside its own drawer, face, specimen or tray. The ground, hairlines and ink never take a theme colour.

**The Brass Only Rule.** Brass is the only chrome accent, and it marks state: links, focus, pressed controls and the primary tray action.

## Typography

**Display Font:** Hanken Grotesk, self-hosted as `site/public/fonts/hanken-grotesk-latin.woff2` (weights 400 to 600, Latin subset), with system-ui and the system Chinese sans fallbacks.
**Body Font:** the same family.
**Label/Mono Font:** Azeret Mono 400, self-hosted as `site/public/fonts/azeret-mono-400-latin.woff2`, for ids, hex codes, counts and contrast figures.
**CJK Label Face:** the system Songti or Noto Serif CJK family, for the Chinese names on the paper slips. No font file is shipped for it.

**Character:** a plain grotesk for the interface and a fixed-width face for data. The Chinese names are set in a serif on paper, as label text on a cabinet.

### Hierarchy
- **Display** (600, clamp(1.7rem, 1.2rem + 1.8vw, 2.5rem), line-height 1.2): the one-line masthead headline.
- **Headline** (600 on the masthead; tray and install headings inherit the browser's bold, 1.7rem and 1.5rem): tray title and install heading.
- **Title** (browser bold, 0.95rem for tray sub-headings and 1.05rem for install-card headings): sub-headings.
- **Body** (400, 16px, line-height 1.65): running text. The lead is capped at 66ch; notes at 70ch.
- **Label** (400, 0.9rem for chips and buttons; 0.78rem for drawer meta and download links; 0.85rem for figure captions): interface labels.
- **Slip CJK** (700, 1.15rem vertical, line-height 1.15, letter-spacing 0.12em; English slip 0.98rem horizontal): the theme name on the slip.
- **Mono** (400, 0.72rem to 0.78rem, tabular numerals): ids, hex and contrast ratios.

## Layout

The container is `min(2560px, 100% - 2 * var(--gutter))` with `--gutter: clamp(14px, 3vw, 48px)`, so the wall keeps adding columns on wide screens (about 10 at 2560px, 14 at 3440px) instead of stopping at a fixed width. The finder bar's ground and rules run edge to edge through a `100vw` pseudo-element while its contents stay in the page column. From 1100px the finder is one row (field, chips, tools) with the status line under it; from 1700px the headline, lead and drawers scale up a step and the install cards stop at 520px. The page is a single column: a compact masthead, a sticky finder bar, the wall, the install cards and the footer. The sticky finder sits at `top: 0` above the wall; below 620px it is static, because stacked field, chips, tools and status would cover half a phone screen.

The wall is a CSS grid of `repeat(auto-fill, minmax(214px, 1fr))` with no gap: the wall is a bank of drawers sharing one hairline (the wall carries the top and left borders, each drawer its right and bottom). Drawer rows share their bottom edge, so the drawer faces line up across a row. Drawers render server-side and are hidden by the script, not removed. Each drawer uses `content-visibility: auto` with a 176px intrinsic size.

Responsive steps: at 900px and below, the finder stacks into field, chips, tools and status, and the tray and specimens go to one column. At 620px and below, the wall becomes two columns, the drawer grid becomes 34px plus content, and the chips scroll horizontally on one line.

Spacing rhythm: the values used are 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 34, 40 and 56px. Drawer padding is 20px top and 14px sides (18px and 8px on phones). The tray padding is 18px by 22px.

## Elevation & Depth

Drawers carry one elevation, the hairline border they share with their neighbours; they have no shadow and do not move. Hover lightens the drawer's background and the brass pull goes from 55% to full opacity. Only the tray floats.

### Shadow Vocabulary
- **Tray** (`box-shadow: 0 24px 60px -12px var(--shadow)`): the detail dialog only. Its scrim is `rgb(18 14 10 / 0.62)` in both modes.
- **Slip edge** (`box-shadow: inset 0 0 0 1px rgb(31 26 20 / 0.18)`): a hairline that makes the paper slip read as paper.
- `--shadow` is `rgb(60 44 20 / 0.22)` light and `rgb(0 0 0 / 0.5)` dark.

### Named Rules
**The One-Elevation Rule.** A drawer is a hairline, never a hairline plus a shadow. Only the tray, which sits over the wall, has a shadow.

## Shapes

Corners are small and mostly square-leaning. The drawers are square and meet at shared hairlines, the face inside each is 6px, the paper slip is 2px, and the finder field and tray are 10px. The chip is a full pill (999px). The global focus rule sets a 4px radius on whatever element has focus.

Each drawer's head is a pull: a 34px by 5px bar with a 3px radius, centred on the top edge, in brass at 55% opacity that goes to full opacity on hover or focus. The slip hangs vertically down the left column of the drawer; in English it runs horizontally across the top.

## Components

### Drawer
One theme is one drawer: a 40px slip column, a face, and a meta line with the id and the contrast figure. The whole drawer is the hit target for the detail dialog through an invisible button; the three download links (Windows, macOS, Linux) live in that dialog.

- **Rest:** Drawer Lacquer background, shared hairline borders, no shadow.
- **Hover / focus:** a lighter background, a full-opacity brass pull, and the face leans 3px out of the drawer (the drawer itself never moves, so the pointer target stays put). Keyboard focus shows a 2px brass outline drawn inside the drawer and the same lean.
- **Add slot:** a transparent drawer at the end of the wall that points to `themes/`; it is hidden while a search or filter is active.

### Slip
- **Shape and colour:** Rice Paper fill, 2px radius, Slip Ink, paper edge hairline.
- **Chinese:** vertical text, Songti or Noto Serif CJK, 700, 1.15rem, 0.12em tracking.
- **English:** horizontal across the top of the drawer, grotesk at 0.98rem.

### Face (candidate window)
The face is the drawer's window. It uses the theme's own surface, text and border colours, a 6px radius and 9px by 8px padding. Inside it, the candidates sit in a wrapped row of small numbered labels; the first candidate has the theme's highlight colour. The face is labelled as a drawing (`aria-hidden`), and the page note says previews are illustrations.

### Finder Bar
A sticky grid below the masthead: a search field with an inline colour picker and a `/` hint, then the hue chips, then the sort select and the swap toggle, and a live status line.

- **Field:** Drawer Lacquer, hairline border, 10px radius, 46px input at 1.05rem. Focus sets a brass border and a 2px brass outline at 1px offset. The `/` hint hides on focus and on coarse pointers.
- **Colour picker:** 34px square with a 26px native colour input. It takes the same focus ring.
- **Status:** muted, 0.85rem, tabular numerals, `aria-live="polite"`.

### Start-here Guide
One line under the finder, before the wall: "Not sure where to start? Try" plus three example pills (`teal`, `#0e7d73`, `github`, mono 0.78rem, 30px, hairline pill) and a muted sentence about the next step (open a drawer, take the file for your system). Clicking an example fills the search. It steps aside (view-transition fade, 0.2s) as soon as a search or filter is active or a drawer has been opened, and returns when the wall is whole again. Nothing is stored. The empty state carries the same three examples.

### Chip
A colour-family filter: a 14px hue dot, a label at 0.9rem, and a mono count at 0.72rem, in a 34px-high pill with a hairline. Hover sets a brass border. Pressed fills brass with On Brass text. Chips with zero matches dim to 45% opacity.

### Swap Toggle
A two-segment light and dark control, 32px high, 8px radius, hairline-divided. The pressed segment fills brass with On Brass text. It changes the page mode for everything, including the drawers.

### Tray (detail dialog)
A native `<dialog>` at `min(980px, 100% - 24px)`, 10px radius, Drawer Lacquer, with the tray shadow and scrim. A sticky header holds the theme name, id and hue, and the actions: previous, next, share link, and a solid brass close. The body is two specimens (light and dark), then a two-column block with the role table and the download links.

- **Buttons in the tray:** 34px high, 8px radius, hairline. Hover sets a brass border. The solid close is brass.
- **Take-away links:** 42px minimum height, brass hairline, brass text. Hover fills brass with On Brass text.

### Specimen
One mode's candidate window at large size: 10px radius, 18px by 20px padding, the theme's own colours, 1.15rem text. Under it, a caption with the mode name and two contrast ratios in mono. The highlight row uses the theme's highlight, and the comments use the theme's muted colour.

On open, the drawer's face morphs into the tray's specimen through a shared view-transition name. That morph runs 0.36s, above the 0.3s interface ceiling below; it is recorded as built drift, not as a rule.

Then the candidate drop plays once per opening: the pre-edit text `pin shuo` is revealed (0.24s), and the candidates fall into place 40ms apart (0.28s each) with the highlight landing on the first. It starts when the morph has finished, so the whole sequence is about 0.55s from the click, a second authored exception to the 0.3s ceiling. Previous and next theme do not replay it. With `prefers-reduced-motion` or without View Transitions support it does not run, or runs without the morph delay.

**Your system.** The tray reads the visitor's platform from the browser (`detectPlatform` in `finder.ts`; phones and unknown systems get nothing). The matching download links come first and carry a small "Your system" mark, and the matching install row is marked the same way. Starting a download (links open in a new tab) tints that platform's install row in brass once, fading over 0.6s; with reduced motion the tint stays, static, until close. Copying a colour or the share link pops the swatch once (0.22s) and announces "Copied" in the tray's status region.

### Editor first-use guide
The editor (`/editor/<locale>/`, its own stylesheet) has a one-row guide under its heading: four numbered pills (pick a starting theme, adjust colours and style, check the contrast, export the files). The first step not yet done is brass-filled; finished steps carry a drawn check and "done" for screen readers; each pill scrolls to its panel and focuses the panel's fold button. Progress comes only from what happened in this session (a pick or `?from=`, a colour or preset change, a passing contrast table, a download or copy); nothing is stored. After the first export a note appears: put each file where its note says, then redeploy; it also says the files are not yet verified in a real input method.

Feedback in the editor, all on the same ease: preview windows blend colours over 0.18s while a base colour is typed; a contrast row whose result changed fades a brass tint once (0.5s); the export file for the current target platform sorts first with a "Your preview target" mark; after a download or copy that file's "where it goes" line fades a brass tint once (0.6s); "Copied" and "Saved" drop in 4px over 0.2s. With reduced motion the tints stay static and nothing moves.

### Light / dark swap
Switching the light/dark segment fades the new colourway in over the old one across the whole page (0.22s, root view transition, flagged by `data-vt="mode"` while it runs). Without View Transitions or with reduced motion it flips at once.

### Install Card
A Drawer Lacquer card with a hairline border, 8px radius and 16px by 18px padding, in a `repeat(auto-fit, minmax(260px, 1fr))` grid. A heading with the platform name and the frontend name in small muted type, then a numbered list in muted 0.92rem text.

## Do's and Don'ts

### Do:
- **Do** flip chrome colours through `light-dark()` on `:root` and the `data-mode` attribute. Components do not branch on mode.
- **Do** give each drawer its own colour set as inline custom properties, both modes, and read them through `light-dark()`.
- **Do** keep brass as a state colour: focus, pressed, primary action and links.
- **Do** use a 2px brass focus outline with a 3px offset (1px inside the search field) and keep the 4px radius.
- **Do** keep motion on `--ease` (`cubic-bezier(0.16, 1, 0.3, 1)`) at 0.15s to 0.3s, and check `prefers-reduced-motion` before starting a view transition. The two authored exceptions are the drawer-to-specimen morph and the candidate drop in the tray, both once per opening.
- **Do** let the hovered drawer stay still and let its face carry the motion.
- **Do** keep the three downloads and the install steps in the detail dialog, reached from every drawer.
- **Do** label previews as drawings on the page.

### Don't:
- **Don't** tint the ground, drawer lacquer, hairlines or ink with a theme colour.
- **Don't** fill large areas with brass. It is for state and primary actions.
- **Don't** use hard offset shadows or a coloured shadow. Shadows are soft and built from `--shadow`.
- **Don't** add third-party scripts, inline scripts or analytics beyond Hagilight's own. The site ships first-party scripts (`mode.js`, the finder and Hagilight's footer module) and Hagilight's analytics (PostHog, Google Analytics, 51LA), each waiting for the visitor's consent.
- **Don't** use icon glyphs in the chrome. The build has none; only the favicon.
- **Don't** animate interface motion beyond 0.3s.
