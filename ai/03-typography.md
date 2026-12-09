# 03 · Typography

Family: `--font-family` = 'DINish' (local woff2, SIL OFL 1.1), then the operating system's own fonts. DINish was chosen on 2026-11-16 (T1): a DIN character with real 400, 500 and 600 cuts, tabular figures and distinct l, I and 1. LUN's original specification, Aften Screen (Monokrom), is not available via open font services and is not used.
Weights: `--weight-regular` 400, `--weight-medium` 500; `--weight-strong` 600 in the desktop and web profiles.

**LUN-3.1** NEVER any other weight. `--weight-strong` (600) belongs to the profiles: desktop software (chapter 17) and the web (chapter 18) use it, and LUN-3.12 says what each weight does there. Device surfaces stay on 400 and 500. (A43) (FD13)

## Roles
<!-- tokens:begin typography-roles -->
| role | weight | device (OS, SmartHome, E-Ink) | web | desktop |
|---|---|---|---|---|
| display | 500 | `--text-display-size` 34px, tracking -0.03em, leading 1.05 | hero `--text-web-hero-size` clamp(44px,min(10.5vw,15vh),168px), tracking -0.04em, leading .95; section `--text-web-section-size` clamp(40px,7vw,112px), tracking -0.035em, leading 1; lede `--text-web-lede-size` clamp(18px,1.6vw,24px) | `--text-app-title-size` 24px |
| body | 400 | `--text-body-size` 15px, leading 1.6 | `--text-web-body-size` 18px, leading 1.6 | `--text-app-body-size` 14px |
| label | 400 | `--text-label-size` 13px | 13px | 13px |
<!-- tokens:end typography-roles -->

The table holds the core's values: the device column, the web column as the scale of the reference templates, and the desktop column at size L. The profiles set their own sizes: desktop software per size (LUN-17.31), and the web takes the desktop's scale and keeps only the hero size, as H0 (LUN-18.5).

**LUN-3.2** On a device a subhead is body size at 500; in the profiles a heading is a level of the scale in `--weight-strong` (LUN-3.12, LUN-18.5). Line length is at most `--text-measure` 70ch.

## Rules
- **LUN-3.3** MUST build hierarchy from size and weight first, then space. (W2)
- **LUN-3.4** Secondary and tertiary text use `--text-secondary` and `--text-tertiary`. NEVER use colour for emphasis. (W2)
- **LUN-3.5** Labels: lowercase, no letter-spacing, NEVER set in capitals by style (`text-transform`). A size name (XS, M), an acronym and the wordmark keep their own capitals. Only when they do a job the heading does not.
- **LUN-3.6** NEVER place a decorative kicker/eyebrow line above a heading.
- **LUN-3.7** Headings and body use natural sentence capitalization. Wordmark: LUN.
- **LUN-3.8** SHOULD spell out numbers used as statements ("Eighteen apps"); digits for measurements, times, prices.
- **LUN-3.9** Tone: declarative, matter-of-fact. No exclamation marks, no superlatives, no emoji.
- **LUN-3.10** The stack is `'DINish', system-ui, -apple-system, 'Segoe UI', 'Hiragino Sans', 'Yu Gothic UI', 'Microsoft YaHei UI', 'Malgun Gothic', 'Noto Sans', sans-serif`. DINish covers Latin (including Eastern Europe) and Cyrillic. A script it does not cover (Greek, CJK, Arabic, Hebrew, Thai, Devanagari) falls back to the operating system's face for that script: macOS and Windows pick their own when the system-ui entries have no glyph. MUST NOT load a remote font and NEVER bundle another face for them. (T2)
- **LUN-3.11** Desktop software sets line height from four tokens only: `--text-body-leading` (1.6) for running text, `--text-section-leading` (1.2) for headings, `--text-control-leading` (1.4) for text in and under controls (help, errors, alerts, cells, graph names) and `--text-tight-leading` (1.1) for one-line labels and titles in a fixed height. NEVER a raw line height. (VT1)
- **LUN-3.12** In desktop software and on the web (LUN-18.5) each weight has one job. `--weight-strong` orders and names: titles and headings, the open part of a Workspace path, the names of fields and facts, the heads of a Stage table, the names of timeline tracks and graph nodes, the titles of alerts and empty states, large figures. `--weight-medium` acts and shows where one is: buttons, the segments of a SegmentedControl, the current tab and step, the chosen frame of a graph. `--weight-regular` is read: values, running text, hints, the options of a choice, rows that start an action, a table's first column. Weight says the role, size the level. A name, a title and a value are in the text colour. Where its neighbours are as heavy, weight does not tell the active one, and no line is added for it: the active timeline track is told by its tinted clips (LUN-12.36). The column names of the table to work in (DataTable) are `--weight-regular` in the text colour, so that the column worked in stands out at `--weight-strong`. A text button NEVER stands inside a sentence. (FD13) (FD18) (DT4) (WP2)
