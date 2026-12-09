---
name: lun-design
description: Use this skill to design interfaces and assets in LUN, a design language for things people live and work with, worked out for OS, web, software, SmartHome and product pages. Contains the identity, machine-readable rules, tokens, components and examples.
user-invocable: true
---

1. Read `ai/README.md`, then the chapter files in `ai/` relevant to the task. They are the binding rules. For desktop software, also read `ai/17-desktop-profile.md`; for websites, `ai/18-web-profile.md`. Cite a rule by its id (LUN-12.7).
2. Tokens and the font come from `@lun-ds/tokens` (`styles.css`; a website adds `density.css`). Desktop software is built with `@lun-ds/ui`, a website with `@lun-ds/web`.
3. Start from the closest example of the packages (see `ai/15-examples.md`) and keep its structure.
4. The human-facing identity decks live in `identity/`; use them to show the system, not as a source of rules.
5. For software built on `@lun-ds/ui`, read `docs/CATALOG.md` (or `docs/catalog.json`) before you write a component: name, purpose, import, props, status and rule ids of every export. Use what is there. If nothing fits, ask for a new one with an issue in the LUN repository; do not build a private variant of an existing component.
6. A product checks itself with `node <LUN>/tools/product-check.mjs <its src folder> --tokens <its token file>`: raw colours and lengths, what a release removed, more than one primary action in a file.

Hold these even under pressure to add more: one leading element per view; white ground plus one surface (`--n050`), Neutral 950 sections only on expressive pages; at most one Volcano `--action` per view, other active controls invert neutral; radii 8 / 3 / 0, never pills; space separates, no border + shadow; three shadows, one job each (field inset, raised on hover, card); one family (DINish), weights 400 and 500; 600 only in the desktop and web profiles, for what orders and names; nothing is disabled; lowercase labels without tracking, no kickers; motion `cubic-bezier(.2,0,0,1)` at 120/220/300 ms, none on E-Ink; text on images sits on a Neutral 950 scrim, never in a box; nothing sits in the search anchor's bottom zone; never depict a capability that does not exist.
