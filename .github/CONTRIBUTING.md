# Contributing to LUN

LUN is a design language with a small set of packages. It stays coherent because few things enter it and every rule has a reason. That shapes how a contribution works.

## Before you write code

- **A defect** (something does not do what its rule or its documentation says): open an issue with what you did, what you expected and what happened. A small fix may come as a pull request directly.
- **A change of the design language, a new component, a new prop or token:** open an issue first. These are the maintainer's decisions ([AGENTS.md](../AGENTS.md), "What the maintainer decides"), and a part LUN lacks is built in the Lab and enters `@lun-ds/ui` as alpha, for the product to try. A pull request without that decision will wait.
- **A question about a rule:** the [decision list](../docs/decisions/LIST.md) holds the reason; if it does not answer it, ask in an issue.

## A pull request

1. Read [AGENTS.md](../AGENTS.md): the working rules hold for every change.
2. Run `npm run verify` (on macOS in full; elsewhere `npm run verify -- --quick`, because the screenshot baselines are recorded on macOS).
3. Say in the description what you built, what you left out and what you did not check.
4. Sign your commits off (`git commit -s`). With the sign-off you state, as in the [Developer Certificate of Origin](https://developercertificate.org), that you may contribute the change under the licence of the part it touches: Apache License 2.0 for code, CC BY 4.0 for rules, identity and documentation.

## What does not come in

Product code (a product's commands, data or texts), a second way to do what a rule already decides, a dependency without need, and anything that depicts a capability LUN does not have.
