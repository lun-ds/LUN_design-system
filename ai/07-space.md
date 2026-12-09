# 07 · Space

<!-- tokens:begin space-scale -->
Scale (4px base): `--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 20 · `--space-6` 32 · `--space-7` 48 · `--space-8` 72 · `--space-9` 120.
<!-- tokens:end space-scale -->

<!-- tokens:begin space-fixed -->
Fixed measures: `--space-5` 20px inside every block · `--space-3` 12px between blocks · `--target-touch` 44px hit target.
<!-- tokens:end space-fixed -->

## Layout per medium
- Device (OS, SmartHome): one column of blocks, 22px side margin, search anchor fixed at the bottom edge.
- **LUN-7.1** Search dead zone: the search anchor reserves the bottom of the screen: 124 px on a device, `--web-anchor-zone` (120 px) on a website that has an anchor, and in desktop software the anchor's own height and edge at each size (`--workspace-anchor-bottom`). Nothing sits there except elements of the same hierarchy, such as the field's own results. Primary buttons, detail actions and footers MUST end above it.
- **LUN-7.2** Web: one vertical sequence of full-width sections; contrast through size and ground (white, `--n050`, Neutral 950); body text max 70ch; section padding `--web-section`. A site built with `@lun-ds/web` takes its edge and its spacing from the px system instead (LUN-18.5). Columns only for real comparisons or equal-weight lists (surfaces, principles), never for unrelated content side by side.
- Desktop software: Rail left, one work area, Peek and Inspector right, search anchor bottom (12-shell.md). Sizes, Stage templates and how a view grows: 17-desktop-profile.md (LUN-17.1, LUN-17.10, LUN-17.15).

## Rules
- **LUN-7.3** MUST separate blocks by space (`--space-3` between blocks, `--space-5` inside a block; on the desktop `--gap-group`, LUN-17.31), not lines.
- **LUN-7.4** MUST give each view/section one leading element.
- **LUN-7.5** SHOULD space sibling groups by the gap of their container, not by margins on the items.

## Web spacing
<!-- tokens:begin space-web -->
- `--web-edge` clamp(20px,5vw,72px): page margin left, right, top.
- `--web-section` clamp(72px,12vw,200px): vertical space above and below sections.
- `--web-stack` clamp(20px,3vw,36px): gap between headline, text and action.
- `--web-anchor-zone` 120px: the bottom of a full-height section stays free for the search anchor; hero content ends at `--web-edge + --web-anchor-zone` above the bottom edge.
<!-- tokens:end space-web -->
- **LUN-7.6** NEVER let text sit on a section's bottom edge; NEVER invent another section or edge measure: the measures are the web tokens above, or the px system where a profile takes it (LUN-18.5).

## Presentation grid (slides, 1920 x 1080)
- Margin 120 px on all sides (`--slide-margin`); content 1680 x 840.
- 12 columns of 118 px, gutter 24 px (`--slide-gutter`). Two columns = 260 px, three = 402, four = 544, six = 828.
- Text and live area: text columns 1–6, live columns 7–12; copy is limited to 46 characters per line, so a visual gap remains.
- **LUN-7.7** Gaps between slide elements come from {10, 24, 48, 96}: 10 between blocks, 24 gutter/related items, 48 groups and slide sections, 96 only for large splits. Never 12, 18, 20, 28, 32, 40, 44, 56, 64.
- **LUN-7.8** Title, header strip and bottom margin sit at the same position on every slide; only the content area varies.
- **LUN-7.9** Slide text minimum 24 px.

## Air on slides
- **LUN-7.10** Content height (header strip to last element) stays at or below 650 of 840 px, about 77 %. More slides, never denser ones.
- Between groups at least 48 px, between related items 24 px, between a label and its text 8–10 px.
- **LUN-7.11** A list of more than 3 long rows is split over two slides. One slide, one idea.
- Copy per slide: one heading, at most one lead paragraph of two lines.

## Responsive grid
- 12 columns from 1024 px, 8 from 600 px, 4 below (--web-columns). Gutter --web-gutter, margin --web-edge.
- Slides use the 12-column grid at fixed 1920 × 1080 (120 px margin, 24 px gutter).
- **LUN-7.12** The anchor zone (120 px) is free space, never a tinted band.
- **LUN-7.13** A block stands on the edge of what holds it, and its words start `--control-inset` inside it: a field, a row. A card around rows adds its air first: a tile, a card on a board and an alert stand on the block edge, `--control-between` of the card around, their words one inset further in and their rows and fields hanging out to that air. So a card's words stand its air beyond the words beside it, and that is meant. `--space-5` pads layers and the vertical sides of a block outside the desktop profile, never the start of its text. (VS1) (TI1) (SF4)
