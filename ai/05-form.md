# 05 · Form

<!-- tokens:begin form-radius -->
| token | value | use |
|---|---|---|
| `--radius-surface` | 8px | anything that IS a surface: widget, panel, card, image |
| `--radius-inner` | 3px | small free-standing elements: buttons, slider track/thumb, dots |
| `--radius-none` | 0 | anything touching the edge of its own surface |
<!-- tokens:end form-radius -->

- **LUN-5.1** All four corners equal. NEVER pills or fully rounded shapes.
- **LUN-5.2** Inner radius = outer − padding. 8 − 20 < 0 → edge-hugging children are square. In desktop software `--radius-surface` grows with the size by the Rail's padding plus `--radius-inner`: XS 7, S 7, M 11, L 11, so that a control at a card's edge has `--radius-inner` at every size. A block deeper inside a card has `--radius-inner`, NEVER the card's radius. A tile among equal tiles and a card on a board are cards themselves and have `--radius-surface`. (S6) (RL1) (TI1)
- **LUN-5.3** Surfaces are flat. Separate by space and value, not borders.
- **LUN-5.4** Three shadows, one job each: `--shadow-field-inset` for inputs, `--shadow-raised-hover` for an act element on hover and for the shell's floating layers, `--shadow-card` for a tile among equal tiles. NEVER two on one element, NEVER shadow + border. (W5)
- **LUN-5.5** Text fields have no border; their content and label identify them. Parts that carry state (checkbox, radio, toggle, selected row) keep a 3:1 indicator. (K3)
- **LUN-5.6** NEVER glass, blur, backdrop-filter, gradients or stacked effects on surfaces. Single exception: the photo scrim (see imagery).
- **LUN-5.7** A line carries information and NEVER separates blocks: plan architecture and E-Ink contours, the line that shows a flow, a progress or a time (LUN-9.7, LUN-9.8, LUN-17.28), the outline of an empty choice (LUN-17.29). `--line` divides only where space cannot: the rows of a list, E-Ink.
