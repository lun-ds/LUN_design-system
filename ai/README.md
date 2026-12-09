# LUN · AI reference

The rules of LUN, for people and for machines. The same chapters are shown as slides in `identity/`. Each file states rules as MUST, SHOULD or NEVER with exact token names and values. When a rule and an example disagree, the rule wins.

## Start here

Read 01 to 10 first: they are the language (what LUN is, how it is used, type, colour, form, material, space, images, motion, time). 11 and 12 apply it to components and to the shell of software. 13 to 16 are a summary, the opposite, examples and a proof, and add no rule of their own that the earlier chapters do not hold. 17 and 18 are profiles: they hold for one medium only, and where a profile differs from an earlier chapter, the profile wins in its medium.

| Chapters | Hold for |
| --- | --- |
| 01 to 10, 13 to 16 | every medium: a device's own interface (OS, SmartHome, E-Ink), software, websites |
| 11 | the components; a rule there names its medium where it holds for one only |
| 12 | software with a pointer and a keyboard (the values are those of size L) |
| 17 | desktop software only |
| 18 | websites only |

What the profiles change, so that an earlier rule is not read as the last word:

| Earlier rule | Desktop software (17) | Websites (18) |
| --- | --- | --- |
| Weights 400 and 500 (LUN-3.1) | adds 600 for what orders and names (LUN-3.12) | the same (LUN-18.5) |
| Sizes of type (table in 03) | one scale per size XS to L (LUN-17.31) | the desktop's scale, default M; the hero size stays as H0 (LUN-18.5) |
| `--space-3` between and `--space-5` inside blocks (LUN-7.3) | the px system: `--control-*`, `--gap-group`, `--gap-section` (LUN-17.31) | the same px system (LUN-18.5) |
| Target 44 px (LUN-11.41) | at least 24 px, a control 24 to 40 px by size (LUN-17.4) | the desktop's on a fine pointer, 44 px on a coarse one (LUN-18.5) |
| A field's name floats in the empty box (LUN-11.3) | the same | the same, without a script (LUN-18.6) |
| Radius 8 px for a surface (LUN-5.2) | 7 or 11 px by size (LUN-5.2) | the same as the desktop |

## Words

- **Medium**: where an interface lives: a device's own screen, desktop software, a website, a slide.
- **Profile**: the chapter of one medium (17, 18). **Core**: every other chapter.
- **Volcano**: the one warm colour, `--action`; at most one such surface in a view (LUN-4.2).
- **Anchor**: the search field at the bottom of a screen, the one entry to everything.
- **Rail, Peek, Inspector, Branch, Stage, Workspace**: the parts of the software shell (chapter 12). Rail: the narrow navigation at the left. Peek: the column of the current view's actions at the right. Inspector: the page of settings that opens beside the Peek. Branch: the list a Rail item opens. Workspace: where the work is. Stage: a full view over the Workspace for one task.
- **Size**: XS, S, M or L, the setting that scales desktop software and websites (LUN-17.1). **px system**: the measures of a size on a 4 px grid (LUN-17.31).
- **Commit**: the one action that applies what a view has prepared (LUN-12.6). Saving is not a commit.
- **Dwell**: resting the pointer on something long enough that it answers (LUN-9.8). **Line lane**: the place inside a control where a line of progress runs (LUN-17.28).
- **Package**: what a product installs (`@lun-ds/tokens`, `rules`, `ui`, `web`). **Product**: software or a site built with LUN.

## Rule ids
Every rule carries a stable id in bold at its start: `**LUN-12.7**`, chapter 12, rule 7. A table rule carries it in its first cell. Cite a rule by its bare id (LUN-12.7). An id is never reused: a removed rule leaves a gap. A letter and number in parentheses at the end of a rule, such as (W5) or (K1, K4), name the owner's decision in `docs/decisions/LIST.md` of the LUN repository. `npm run check:rules` fails on a duplicate id, on a cited id that does not exist, on a MUST or NEVER line without an id, on a cited decision that is not in the list, and when weights, shadows, target sizes, radii or "nothing is disabled" stop holding together across the chapters, this summary and the tokens.


1. [Foundation](01-foundation.md)
2. [Interaction](02-interaction.md)
3. [Typography](03-typography.md)
4. [Color](04-color.md)
5. [Form](05-form.md)
6. [Material](06-material.md)
7. [Space](07-space.md)
8. [Imagery](08-imagery.md)
9. [Motion](09-motion.md)
10. [Time](10-time.md)
11. [Components](11-components.md)
12. [Shell](12-shell.md)
13. [Rules](13-rules.md)
14. [Anti-LUN](14-anti-lun.md)
15. [Examples](15-examples.md)
16. [Proof](16-proof.md)
17. [Desktop profile](17-desktop-profile.md)
18. [Web profile](18-web-profile.md)

## Summary
- LUN is a design language for things people live and work with: Presence → Access → Duration. Principles: Truth, Precision, Presence, Duration, Continuity.
- Every piece of information has a lifecycle (momentary, task, context, persistent) and a reason to appear and to remain.
- One family (DINish), weights 400 and 500; 600 only in the desktop and web profiles, for what orders and names (LUN-3.12).
- White ground, `--n050` the only extra surface; expressive pages add full-bleed Neutral 950 sections. Cold neutral axis carries everything.
- At most one `--action` (Volcano 400) surface per view. Other active controls use `--control-on` (Neutral 950).
- Radii: 8 px surfaces (7 or 11 px by size in the profiles), 3 px small free elements, 0 at edges. No pills.
- Three shadows, one job each: `--shadow-field-inset` inputs, `--shadow-raised-hover` act elements on hover and the shell's floating layers, `--shadow-card` a tile among equal tiles. Never two on one element, never with a border.
- Space separates blocks (`--space-3` 12 px between, `--space-5` 20 px inside; on the desktop `--gap-group`). No borders between blocks.
- No gradients (except the Neutral 950 photo scrim under text on images), glass, blur, emoji, uppercase labels, letterspacing, decorative kickers.
- Motion: `cubic-bezier(.2,0,0,1)`, 120 / 220 / 300 ms. None on E-Ink or reduced motion.
- Show information when it is needed: an access stays visible, its content stays closed.
- Nothing is disabled: what cannot run is not shown.
- Targets: 44 px on touch and devices; in the desktop profile at least 24 px, a control 24 to 40 px high by size; the web takes these on a fine pointer and 44 px on a coarse one.
- Text pairings reach 4.5:1, non-text indicators 3:1, in every mode.
- One leading element per view or section.
- Never depict a capability that does not exist.
- The search anchor reserves the bottom of the screen; nothing else sits there.
