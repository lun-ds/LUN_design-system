# Using LUN in a project

LUN ships as four packages in one version, on npm under the scope `@lun-ds`. Every release also attaches the archives with their SHA-256 to a GitHub release.

| Package          | Holds                                                                                                                       | Status | For                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------- |
| `@lun-ds/tokens` | CSS custom properties for every medium, light, dark and E-Ink, the px system for sites (`density.css`) and the bundled font | beta   | Any web page, app or prototype; no React needed |
| `@lun-ds/rules`  | The eighteen rule chapters, the agent skill and `index.json`                                                                | beta   | People and AI agents in a product               |
| `@lun-ds/ui`     | React components, the shell and Stage templates on React Aria, with the desktop tokens (sizes XS to L)                      | beta   | Desktop software in React                       |
| `@lun-ds/web`    | CSS and a markup contract with a React binding: header, hero, showreel, cards, forms, article, media, video                 | alpha  | Websites, with or without React                 |

**alpha** means the contract may still change between versions and it is checked in Chromium only. A part of `@lun-ds/ui` can be alpha too: it is built in the Lab for a product to try, carries the `@alpha` tag in its comment and says so in the [inventory](INVENTORY.md) and the [catalog](CATALOG.md).

## Install

```sh
npm install @lun-ds/tokens @lun-ds/ui @lun-ds/rules     # desktop software
npm install @lun-ds/tokens @lun-ds/web                  # a website
```

`@lun-ds/ui` and the React binding of `@lun-ds/web` need `react` and `react-dom` 19.3 as peers.

## Install from the archives

Where a project cannot reach the registry: download the archives and `SHA256SUMS` from the GitHub release of the version (`gh release download v<x.y.z> -R lun-ds/LUN_design-system`), compare the hashes, put the archives in the project's `vendor/` and install them from there, so the lockfile records their integrity:

```sh
npm install ./vendor/lun-ds-tokens-<x.y.z>.tgz ./vendor/lun-ds-ui-<x.y.z>.tgz ./vendor/lun-ds-rules-<x.y.z>.tgz
```

## Use

```css
@import '@lun-ds/tokens/styles.css'; /* any medium */
@import '@lun-ds/ui/styles.css'; /* desktop software */
@import '@lun-ds/tokens/density.css'; /* a website: the px system, then '@lun-ds/web/web.css' */
```

```tsx
import { ActionList, Button, RadioGroup, StatusList, StatusRow, StageFrame } from '@lun-ds/ui'; // desktop software
import { SiteHeader, SiteFooter } from '@lun-ds/web'; // websites, alpha
```

A first screen:

```tsx
<StageFrame title="Project">
  <StatusList>
    <StatusRow label="Name" value="Atlas" />
  </StatusList>
  <RadioGroup label="Language" options={languages} value={language} onChange={setLanguage} />
  <Button variant="primary" onPress={save}>
    Save
  </Button>
</StageFrame>
```

The shell (Rail, Peek, Inspector, Anchor, Dialog) comes with the package: `ShellFrame` places the parts, the product passes labels, items and callbacks. A minimal example is in [`packages/ui/README.md`](../packages/ui/README.md#the-shell-frame-03); the gallery pages `shell-frame` and the others show each part.

Rows that each start an action (recent projects, add a language) are an `ActionList`: `<ActionList label="Recent projects" actions={[{ id, label, description?, icon? }]} onAction={(id) => ...} />`. Nothing stays selected; for one exclusive choice use `RadioGroup`.

Nothing is disabled in LUN: render an action only when it can run, and pass `isPending` while it runs. `isDisabled` still works for the rare case but has no look of its own. A list with nothing in it renders nothing; show an `EmptyState`. [`CHANGELOG.md`](../CHANGELOG.md) lists every renamed prop and component with before and after.

Load `@lun-ds/rules/SKILL.md` in the product's agent instructions, so that agents read the rules and use the packages before writing a component of their own.

## Stage patterns in the Peek

Two patterns of the Stage templates need no component of their own: they are `PeekFrame` slots (LUN-12.29, LUN-12.30).

**Steps** (`StageSteps`): Back is a neutral action, Next is the commit on every step and carries the last step's name on the last.

```tsx
const slots: PeekSlots = {
  actions: at > 0 ? [{ id: 'back', label: 'Back', icon: 'arrow-left', run: () => go(at - 1) }] : [],
  commit:
    at < steps.length - 1
      ? { label: 'Next', icon: 'arrow-right', run: () => go(at + 1) }
      : { label: 'Create', icon: 'check', run: create },
  remove: null,
};
```

**Table** (`StageTable`): what is shown and adding are Peek actions; the Stage says in one line what is shown (`shown`).

```tsx
const slots: PeekSlots = {
  actions: [
    {
      id: 'show',
      label: 'Show',
      icon: 'eye',
      run: noop,
      choices: states.map((s) => ({
        id: s,
        label: s,
        checked: shown[s],
        onChange: (on) => setShown(s, on),
      })),
    },
    { id: 'new', label: 'New project', icon: 'plus', run: add },
  ],
  commit: null,
  remove: null,
};
```

## Pin a version

A product pins one checked archive: keep `vendor/lun-ds-ui-<x.y.z>.tgz` in the repository, install it from there so that `package-lock.json` records its `integrity` hash, and compare the file's SHA-256 with `SHA256SUMS` of the GitHub release (`shasum -a 256 vendor/*.tgz`). A version from the registry is pinned the same way: an exact version in `package.json`, no `^`, and the lockfile committed.

## Update

A new version raises every package together. Coming from 0.8: read [UPGRADE-0.9](UPGRADE-0.9.md) first. Install the new version (`npm install @lun-ds/ui@<x.y.z>` and the others), or replace the archives, and read the release notes for breaking changes. Nothing updates by itself.

## Release (maintainers)

`npm run release -- <x.y.z>` on a clean `main`: it sets the version on every package, packs and checks them, runs the consumer check, publishes to npm (the releaser is logged in to npm and confirms with the second factor), tags `v<x.y.z>` and creates the GitHub release with the archives.

## Check

`npm run check:consumer` installs the archives from `release/` into an empty project outside the repository and uses the four packages the way a product does.
