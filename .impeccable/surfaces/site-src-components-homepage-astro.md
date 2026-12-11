---
version: 1
slug: "site-src-components-homepage-astro"
primary_target: "site/src/components/HomePage.astro"
related_targets: []
---

# Surface brief: theme showcase (home page, zh + en)

Mode: Experience (showcase). The wall of themes leads; the interface recedes.

Audience, job, action: Chinese Rime users on Windows, macOS or Linux who want a candidate-window colour set; find one among 100+ by name, colour family or an exact colour, look at it light and dark, download it for their platform. Proof/content: real theme data from `site/src/data/themes.json`, real contrast figures. Constraints: static Astro, no tracking, JS is progressive enhancement only (one first-party script), previews are CSS-drawn illustrations and are labelled as such.

## Direction contract

THESIS: The site is a 百子柜 (Chinese apothecary cabinet): every theme is one labelled drawer, and finding one means lighting the right drawers, not scrolling a list. It refuses the category default of a hero over a grid of equal preview cards.
OWN-WORLD: Dark lacquer-wood or pale paper-wood ground (light-dark, the "colourway swap" borrowed from the football kit: structure and labels stay, only the ground swaps). Drawer fronts with a hairline, a small brass pull on the top edge, a vertical rice-paper label slip with the Chinese name in ink, and a window in the drawer face showing that theme's real candidate window drawn in its own colours. Brass ochre is the only chrome accent. Latin in Hanken Grotesk, ids and hex in Azeret Mono, Chinese in system Songti/Kaiti-adjacent serif for labels and system sans for UI.
STORY: In one look the visitor sees a wall of many themes, each a real colour set. They type a name, pick a colour family or paste #0e7d73; matching drawers slide together, the rest leave. They pull a drawer open to see it light and dark with exact roles, then take the file for their platform.
FIRST VIEWPORT: Compact masthead (one-line headline, one-line lead, platform names) over a sticky finder bar (search field with colour picker, nine colour-family chips with counts, sort, light/dark swap). Directly under it the drawer wall starts, at least two full rows visible on a 1280x800 desktop and three on a phone-width two-column layout. Primary action: the search field.
FORM: assigned direction 5 of 7 (百子柜), seed:1cacd52b049f22ad. Signature interaction: search/filter re-flows the wall with a view-transition slide, and a drawer opens into a detail tray that morphs from its drawer. Motion grammar: 150-250ms, exponential ease-out, none under prefers-reduced-motion.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
