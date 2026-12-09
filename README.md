# LUN

LUN is a design language for things people live and work with. This repository holds its rules and what is built from them today: tokens, React components for desktop software, and CSS with a markup contract for websites. It reduces by timing, not by hiding: an access stays visible, its content stays closed until it is needed. One typeface (DINish), a cold neutral axis, one warm action colour, space instead of lines.

This repository is the source of LUN: the rules, the tokens, the packages and the identity.

## What is here

| Part               | Where                                                                                                          | Status                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Rules              | [`ai/`](ai/README.md): eighteen chapters as MUST, SHOULD and NEVER with exact tokens and a stable id per rule  | binding; checked for contradictions by `npm run check:rules`                                    |
| Identity           | [`identity/html`](identity/README.md) and `identity/pdf`: the same chapters as slides, as web pages and as PDF | for people; never a source of rules                                                             |
| Tokens             | `packages/tokens` (`@lun-ds/tokens`), generated from one source into `tokens/`                                 | beta                                                                                            |
| Rules as a package | `packages/rules` (`@lun-ds/rules`): the chapters, the agent skill, an index                                    | beta                                                                                            |
| Desktop software   | `packages/ui` (`@lun-ds/ui`): React components, the shell and Stage templates on React Aria                    | beta; each component is `stable` only where the gate proves it ([inventory](docs/INVENTORY.md)) |
| Websites           | `packages/web` (`@lun-ds/web`): CSS and a markup contract, with a React binding; works without React           | alpha                                                                                           |
| Gallery            | `gallery/`: every component in every state and size, the test bench of the gate                                | not published                                                                                   |

## Use it

```sh
npm install @lun-ds/tokens @lun-ds/ui      # desktop software in React
npm install @lun-ds/tokens @lun-ds/web     # a website
```

[Using LUN in a project](docs/USING.md) has the first screen, the shell and how to update. [The catalog](docs/CATALOG.md) lists every export of `@lun-ds/ui` with its props. A project that works with AI agents loads [`SKILL.md`](packages/rules/SKILL.md) (it ships in `@lun-ds/rules`).

## Read it

Start with [`ai/README.md`](ai/README.md): it says where to begin, what each chapter holds for and what the words mean. The [decision list](docs/decisions/LIST.md) holds the reason behind every rule; a rule ends with the code of its decision.

## Work on it

```sh
npm install
npm run gallery        # the gallery at http://127.0.0.1:5199
npm run verify         # the gate: format, lint, types, build, rules, tests, packages, the browser tests
```

Node 24 or newer. The screenshot tests compare with no tolerance and their baselines are recorded on macOS; elsewhere run `npm run verify -- --quick`. [CONTRIBUTING](.github/CONTRIBUTING.md) says how a change comes in, [AGENTS](AGENTS.md) holds the working rules for people and for agents, [open work](docs/OPEN.md) what is unfinished or unchecked, the [plan](docs/PLAN.md) what version 1 means.

## Licence

- Code (`packages/`, `tools/`, `gallery/`, `tokens/`): [Apache License 2.0](LICENSE).
- Rules, identity and documentation: [CC BY 4.0](docs/LICENSE). Credit "LUN design system by Fabian Schmidt".
- DINish is under the SIL Open Font License 1.1 (`assets/fonts/dinish-OFL.txt`), Tabler Icons under MIT (`packages/ui/src/assets/tabler/LICENSE`).
- The name LUN is not licensed with them: say that something is built with LUN, do not call it LUN. See [NOTICE](NOTICE).
