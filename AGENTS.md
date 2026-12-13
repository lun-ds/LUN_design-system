# Working rules for LUN

For everyone who changes this repository, people and AI agents alike. Read this first.

## Read before any change

1. [`docs/PLAN.md`](docs/PLAN.md), section **Now**, and [`docs/OPEN.md`](docs/OPEN.md).
2. [`ai/README.md`](ai/README.md) and the rule chapters your change touches. They are the binding design rules.
3. [`CONTRIBUTING.md`](.github/CONTRIBUTING.md) for how a change comes in.

## What this repository is

- **The source of LUN:** rules, tokens, packages and identity are maintained and versioned here.
- **Rules:** `ai/`, eighteen chapters with a stable id per rule; chapter 17 is the desktop profile and chapter 18 the web profile. `npm run check:rules` checks the ids and that the rules agree with each other and the tokens. `identity/` shows the same chapters to people and is never a source of rules.
- **Tokens:** one source, `packages/tokens/src/tokens.json`; `tokens/` and `packages/ui/src/tokens.css` are generated from it.
- **Packages:** `packages/tokens` (`@lun-ds/tokens`), `packages/rules` (`@lun-ds/rules`), `packages/ui` (`@lun-ds/ui`, React and TypeScript on React Aria) and `packages/web` (`@lun-ds/web`, CSS and a markup contract).

## What the maintainer decides

Stop and ask (open an issue) when a change needs one of these:

1. **The design language.** Any rule, any token value, any look or behavior of a component or pattern.
2. **What enters or leaves LUN.** A new component, pattern or package. A product asks for it in an issue; the owner decides, and a part enters through the Lab as an alpha part that the product tries (MD2).
3. **A public contract.** Exported names, props, token names, the markup fixtures of `@lun-ds/web`, the shape of the catalog.
4. **Legal.** Fonts, icons, images, licences.
5. **A new runtime dependency.**
6. **A version, and anything published.**

## Working rules

1. **A rule changes only through a decision.** Each change to a MUST or NEVER has a numbered row in `docs/decisions/LIST.md` with its date. A product never works around a rule silently: it asks for a decision or records its own adaptation in its own repository.
2. **One change, every place.** A changed rule updates its chapter, the identity deck of that chapter, the tokens and the package together, or the change says what is still behind.
3. **Generated files are never edited by hand.** Run the generator (`npm run tokens:generate`, `inventory`, `catalog`, `atomic`, `web:icons`, `identity:shots`, `identity:pdf`).
4. **No product code.** No command, project model, locale catalog or device logic of a product enters LUN. Components take content and callbacks.
5. **Truth rule.** A document never claims more than the repository holds. A component is `stable` only when the gate proves it; otherwise it is `beta` or `alpha`. LUN's own rule applies to LUN: never depict a capability that does not exist.
6. **Accessibility is part of the rule.** A token pair that fails its contrast, or a control without a keyboard path, is a defect, whatever a chapter says.
7. **The gate is local.** `npm run verify` is the gate (`--quick` skips the browser tests). Run it in full before a change is merged.
8. **Report what was not done.** A change says what it built, what it left out and what it did not check. What stays open goes into `docs/OPEN.md`.

## Language

Everything in this repository is in English.
