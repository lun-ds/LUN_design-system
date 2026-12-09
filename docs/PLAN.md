# Plan

## Now

- **Released:** 0.10.0 of `@lun-ds/tokens`, `rules`, `ui` and `web` (2026-12-09), the first public version, on npm: the px system on a 4 px grid in every area and on the web, a dark theme for desktop software, the shell, fourteen Stage templates, table, timeline, player, graph, widgets with data views; `@lun-ds/web` (alpha) on CSS and a markup contract.
- **Open:** [open work](OPEN.md) lists what is proposed, unfinished and unchecked.

## Version 1

LUN is version 1.0 when all of this holds:

1. **One source of rules without contradictions.** Eighteen chapters; every MUST and NEVER has a stable id; every change has a decision; a check finds no rule that another rule or a token contradicts.
2. **One source of tokens.** The core CSS, the packages' CSS and the value tables in the chapters are generated from it, and the gate fails on drift. Every text and control pairing passes its contrast test.
3. **One set of components.** `@lun-ds/ui` holds what desktop products use, the shell included, each component with a gallery page per state and size, an accessibility check and a screenshot baseline, and a status that the gate proves. `@lun-ds/web` is beta: its contract is stable and it is checked in Firefox and Safari.
4. **Versions.** A tag, an archive and its SHA-256 per version; a changelog that names breaking changes.
5. **Agents.** A generated catalog of components and a `SKILL.md` that sends product code to the packages.
6. **Two products on one version.**

## After version 1

Each item needs a product that has proven the need.

- Components for device and machine interfaces (gauge, sensor tile, alarm panel, trend chart) and the SmartHome parts that are reference prototypes today.
- A documentation site.
- The physical language beyond chapter 06.

## How a version is made

All packages carry one version. `npm run release -- <x.y.z>` on a clean `main` sets it, packs and checks the packages, publishes them and creates the GitHub release with the archives and their hashes. A 0.x version may break; the [changelog](../CHANGELOG.md) names every break, and an upgrade guide comes with a forced update.
