# @lun-ds/tokens

LUN's tokens for every medium (OS, web, SmartHome, E-Ink, desktop) as CSS custom properties, with DINish bundled.

```css
@import '@lun-ds/tokens/styles.css';
```

Modes: `[data-theme="dark"]` and `[data-surface="eink"]` on any ancestor. Desktop software uses `@lun-ds/ui`, whose `tokens.css` adds the sizes XS to L. A website adds `@lun-ds/tokens/density.css` after the styles: the same px system (control heights, insets, gaps, the desktop's type scale and weights), default size M, `data-density` on any element for another (LUN-18.5). The rules for using the tokens are in `@lun-ds/rules`.

Built from `/tokens` and `/assets/fonts` of the repository. `/tokens` is generated: see below. The font is under the SIL Open Font License 1.1 (`fonts/dinish-OFL.txt`).

## One source

Every value lives once, in `src/tokens.json` (DTCG format; a `$value` is a CSS value, `{colors.neutral.n600}` a reference). `npm run tokens:generate` at the repository root writes from it:

- `tokens/*.css`, the core for every medium (light, dark, E-Ink).
- `tokens/density.css`, the px system for sites: the tokens flagged `density` at the sizes XS to L, M as `:root`.
- `packages/ui/src/tokens.css`, the desktop profile (sizes XS to L through `[data-density]`).
- the value tables in `ai/` between `<!-- tokens:begin NAME -->` and `<!-- tokens:end NAME -->`.

`npm run tokens:check` fails when a generated file differs from the source; `npm test` runs it. Never edit a generated file by hand.

Reading the source:

- A leaf key is the CSS name without `--` and is unique. Groups only organise; the top-level groups `colors`, `typography`, `spacing`, `fonts` and `desktop` name their file in `$extensions.lun.file`.
- `$extensions.lun`: `dark` and `eink` re-bind a token in that mode; `media` sets it inside a media query; `density` puts a token in `density.css`; `desktop` puts a core token in the desktop profile (`true` keeps its value, a value overrides it there); `sizes` gives `xs`, `m` and `l` (the desktop value is S); `kind` and `doc` feed the `@kind` comment and the chapter tables.
- The group `desktop` holds tokens only the desktop profile has; its subgroup `derived` is declared on every `[data-density]` scope.
- In the desktop profile a reference to a literal colour is written as the colour; in the core it is `var(--name)`.

Tests: `tests/generated.test.mjs` compares the generated CSS with `tests/baseline/`, the files of `baseline-2026-11-12` with the value changes marked in comments; `tests/contrast.test.mjs` computes WCAG contrast for every pairing in every mode and lists the known failures.
