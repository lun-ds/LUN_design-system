# 04 · Color

## Neutral (cold axis, hue 262°)
<!-- tokens:begin color-neutral -->
`--n000` #FFFFFF · `--n050` #F9FBFE · `--n100` #EFF2F8 · `--n200` #D3D8DF · `--n300` #B6BBC4 · `--n400` #999FA9 · `--n500` #7D838F · `--n600` #656C78 · `--n700` #4F5661 · `--n800` #3D434D · `--n850` #2C3039 · `--n900` #1C1F26 · `--n950` #0A0D13
<!-- tokens:end color-neutral -->

## Families = categories
<!-- tokens:begin color-families -->
| family | category | 200 | 400 | 600 | 800 |
|---|---|---|---|---|---|
| Water `--water*` | media | #B9DDD9 | #7AB1AC | #477D78 | #21514D |
| Ice `--ice*` | work | #BED9EB | #83AAC5 | #517790 | #2B4C61 |
| Olive rock `--olive*` | workshop | #DED4B9 | #B3A37B | #7F704A | #534625 |
| Tundra `--tundra*` | field | #CADAC1 | #95AD89 | #637957 | #3B4E31 |
| Volcano `--volcano*` | system + action | #F9C9AB | #F2832D | #AE5500 | #723400 |
<!-- tokens:end color-families -->

Category strings in components: `media | work | workshop | field | system`.

## Signal (system-reported states only)
<!-- tokens:begin color-signal -->
`--signal-danger` #9B2423 · `--signal-warning` #F9A900 · `--signal-info` #005387 · `--signal-success` #237F52. Always paired with words.
<!-- tokens:end color-signal -->

## Semantic roles (use these)
`--surface-page`, `--surface-block`, `--surface-selected`, `--line`, `--text-primary`, `--text-secondary`, `--text-tertiary`, `--action`, `--action-ink`, `--control-on`, `--control-on-ink`, `--focus-ring`.

## Modes
- Light (default): action = Volcano 400 + Neutral 950 ink.
- Dark `[data-theme="dark"]`: neutrals flip lightness, roles re-bound; action stays Volcano 400 + Neutral 950 ink (`#0A0D13`). `--text-tertiary` is `--n800`, the first dark step that reaches 4.5:1 on page, block and selected (K4); `--text-secondary` is `--n850`, one step lighter, so the two stay apart (K6). `--focus-ring` is Volcano 400 in dark (K2a). Blocks on dark carry no extra fill in examples.
- E-Ink `[data-surface="eink"]`: no hue; action = Neutral 950 + white; separations use `--line` contours.

## Rules
- **LUN-4.1** MUST keep white as the ground and `--n050` (`--surface-block`) as the only extra ground. `--surface-selected` and `--surface-raised` are not grounds: they are the state of a thing and the surface of a card or layer on these grounds. Dark re-binds the same roles. Expressive pages (web, editorial, product) may add full-bleed Neutral 950 sections for contrast; no other grounds.
- **LUN-4.2** MUST have at most ONE `--action` surface visible per view.
- **LUN-4.3** Active toggles/selected controls MUST invert neutral (`--control-on`), NEVER tint with an accent.
- **LUN-4.4** NEVER use category colors for buttons or decoration; only for category dots/identity. Two uses are named and are not decoration: the kind of a Timeline track (LUN-12.36), and the colours of code, which are tokens of their own from the same families (`--syntax-keyword`, `-string`, `-number`, `-name`, LUN-11.115) and never the category tokens. (MD26)
- **LUN-4.5** NEVER use signal colors for brand or action.
- **LUN-4.6** MUST remain usable in greyscale; color is never the only carrier of information.
- **LUN-4.7** Every text pairing MUST reach 4.5:1, and every non-text indicator that tells a state by itself 3:1, in every mode. A category dot and a signal colour never stand alone: each is paired with its word (LUN-4.6, LUN-4.9), and the word is what is read. `--text-tertiary` is `--n600` in every medium (5.29:1 on white); dark uses `--n800`. (K1, K4)
- **LUN-4.8** `--focus-ring` is Volcano 600 (5.12:1 on white); in dark it is Volcano 400, which reaches 3:1 on every dark surface. The primary action stays Volcano 400. The ring shows for keyboard focus only. (K2, K2a)
- **LUN-4.9** Ink on a signal surface is the same in every mode, because the surfaces do not change: white on danger, info and success; Neutral 950 on warning. Use `--signal-danger-ink`, `--signal-warning-ink`, `--signal-info-ink`, `--signal-success-ink`, one per signal. (K5, K5a)
- **LUN-4.10** Danger as words, as a line or as a dot on a page surface uses `--text-danger`: the signal colour in light and a lighter red (`#F2706D`) in dark, where the signal colour reaches only 2.6:1. A surface in the danger colour keeps `--signal-danger` and its ink (LUN-4.9). (DK3)
