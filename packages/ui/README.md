# @lun-ds/ui

LUN for desktop software: React components, the shell and the Stage templates, on React Aria.

```tsx
import {
  ActionList,
  Button,
  TextField,
  RadioGroup,
  StatusList,
  StatusRow,
  StageFrame,
  StageSingle,
} from '@lun-ds/ui';
import '@lun-ds/ui/styles.css';
```

React and React DOM are peer dependencies. Install React Aria from the package lock. All fonts and icons are bundled; nothing is loaded from another server and no application API is required. `styles.css` includes tokens, controls and templates; `tokens.css` is available separately. Components accept content and callbacks, never a product's service.

The desktop profile (chapter 17 of the rules): semantic tokens, sizes XS, S, M, L and Auto, 600 for what orders and names, Stage templates. Neither a default desktop size nor hover behavior grants permission to hide essential Stop controls on touch devices.

From 0.2: `Button` and `IconButton` take `variant` (`ghost`, `primary`, `solid`, `danger`, `text`); `RadioGroup` is the exclusive choice as rows; `SearchField` is the field a search is typed in; `NumberField` is a number typed, stepped with the arrows or dragged, with its unit; `SegmentedControl` is one choice out of a few in a line (a viewport, say); `ActionList` is rows that each start one action, each with an arrow or an icon (`actions`, `onAction`, no selection; a product's `ChoiceList` without `selected`); `StatusList` holds `StatusRow`s, or `StatusGroup`s of them (from the next release: `layout`, `grey`, `values`; without grey by default); `Tabs` takes `TabPanel` children; `StageSplit` and `StagePreview` take a `kind` that names the surface whose splitter is remembered. Nothing is disabled in LUN: do not render an action that cannot run. `isDisabled` still works but has no look; `isPending` shows a running action. A list with no rows renders nothing, so show an `EmptyState`. Icons: `npm run icons:add -- <name>` at the repository root adds an Iconoir icon with its hash. [`CHANGELOG.md`](../../CHANGELOG.md) lists every rename.

## The shell frame (0.3)

Rail, Peek, Inspector, Anchor and Dialog as [chapter 12](../../ai/12-shell.md) describes them. The product brings the content, the labels and the callbacks; no command, project or locale of a product is inside. A Stage has no Inspector (LUN-17.7): `ShellFrame` draws none while `stage` is set, and its Peek holds the Stage's actions and commit.

```tsx
import {
  AnchorBar,
  DialogHost,
  PeekFrame,
  RailFrame,
  ShellFrame,
  StageFrame,
  useAnchorSearch,
  useShellEsc,
} from '@lun-ds/ui';

function App() {
  const [stage, setStage] = useState<string | null>(null);
  const search = useAnchorSearch();
  useShellEsc({
    search: search.esc,
    stage: { active: () => stage !== null, dismiss: () => setStage(null) },
  });
  return (
    <ShellFrame
      workspaceLabel="Workspace"
      workspace={<h1>Atlas</h1>}
      stage={stage && <StageFrame title="Settings">…</StageFrame>}
      rail={
        <RailFrame
          label="Navigation"
          home={{
            label: 'Home',
            icon: 'network',
            run: () => setStage(null),
            current: stage === null,
          }}
          leave={
            stage ? { kind: 'close', label: 'Close Settings', run: () => setStage(null) } : null
          }
          search={{ label: 'Search', run: search.show }}
          foot={[
            {
              id: 'settings',
              label: 'Settings',
              icon: 'settings',
              run: () => setStage('settings'),
            },
          ]}
        />
      }
      peek={<PeekFrame navLabel="Sections" toolbarLabel="Actions" />}
      anchor={
        <AnchorBar
          label="Search"
          context="Workspace"
          clearLabel="Clear"
          moreLabel="More"
          emptyLabel="No matches"
          providers={[]}
          open={search.open}
          inputRef={search.input}
          onOpenChange={search.onOpenChange}
          onChoose={() => true}
        />
      }
    />
  );
}
// Wrap the app in <DialogHost> and call useShellDialogs().show({ title, body, cancelLabel, failureMessage, answers, emphasised }).
```

Set the size on `<html>` with `useDensity`; `ShellFrame` fills its parent, so give it a height. The Rail's top is Home (`mandatory` leaves it out during a mandatory step, and the product gives that step no Esc), then Back (a Stage over another) or Close (nothing below); Esc does what that second item does. The empty-Peek switch is `peekEmpty` (`wide` by default, `card`, `quiet`) with `peekIsEmpty`. `RailFrame` takes `duplicateRailIcons` as a check that no two items share an icon. The gallery pages `shell-frame`, `rail-frame`, `peek-frame`, `inspector-frame`, `anchor-bar` and `dialog-host` show every part at XS to L.
