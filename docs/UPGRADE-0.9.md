# Upgrading from 0.8 to 0.9

For the people and agents of a product that builds on `@lun-ds/*` 0.8. 0.9 is a forced update: the older measures are gone, not deprecated, and a few components changed their props or their look. A 0.x version keeps no aliases (brief 07). Every change has its decision in the [decision list](decisions/LIST.md); the full list of what changed is the [changelog](../CHANGELOG.md).

## The steps

1. Install the 0.9 archives of all six packages together ([USING](USING.md)).
2. Run the product check over your source: `node <LUN>/tools/product-check.mjs <src> --tokens <your token file>`. It finds the removed tokens, `Tag`, `ActionList` `surface` and `TextField` `error` on one line, plus raw colours and lengths. It reads lines, so a prop set over several lines is not found: search for it yourself.
3. Work through the three lists below, run your own gate, look at every view once at sizes XS to L and in `data-theme="dark"`.

## 1. Removed: your code does not run or does not look right until you change it

| Was                                         | Now                                                                                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `--field-height`                            | `--control-height` (24, 32, 36, 40 at XS to L)                                                                                             |
| `--gap-compact`, `--gap` (desktop)          | `--control-gap` inside an element, `--control-between` between elements, `--gap-group` between blocks                                      |
| `--pad-block`                               | `--gap-group`; outside the desktop profile `--space-5`                                                                                     |
| `--icon-rail`, `--icon-list`                | `--control-line-height` (an icon is as high as the text line)                                                                              |
| `--target-min` (44)                         | on the desktop `--control-height`; for touch media `--target-touch` (44)                                                                   |
| `--gap` outside the desktop profile (10 px) | `--space-3` (12 px: two pixels more)                                                                                                       |
| `--control-inset` as 8, 10, 12, 14          | same name, now 8, 8, 12, 16 (a product that wrote the old numbers must change)                                                             |
| `Tag`                                       | on or off: `Switch` or `Checkbox`; a shortcut: a ghost `Button`; a plain label: `StateLine` or `CategoryDot`. The device kit's `Tag` stays |
| `TextField` `error`                         | `isInvalid` and the system's message linked with `aria-describedby`                                                                        |
| `ActionList` `surface="plain"` or `"block"` | remove it: one look, on the choices' measures                                                                                              |
| `AnchorBar` without `clearLabel`            | `clearLabel` is required: the word for the cross of the taken field                                                                        |
| `WidgetGrid` `rowHeight` default of 80      | no default: a row is 56, 72, 88 or 96 by size; a number you set still holds                                                                |
| `<img>` of an `Icon` (`img.ui-icon`)        | a `span.ui-icon` with a mask over `currentColor`; a test or a style that reads `img` or its `src` must read the mask instead               |
| `.ui-radio-description`                     | `.ui-choice-description`                                                                                                                   |

Radio rows now carry a circle instead of a tick, and a button's text is wrapped in `span.ui-button-label`: a selector that reached into a button's text node needs a look.

## 2. Changed look and geometry: nothing breaks, but your own layout may sit wrong beside it

- **Token values** (read them, do not copy the old numbers): `--rail-width` and `--peek-width` 32, 40, 52, 56 (were 36, 44, 52, 64); `--rail-pad` 4, 4, 8, 8; `--shell-edge` 8, 12, 16, 20; `--shell-gap` 4, 8, 8, 8 (was 10); `--radius-surface` 7, 7, 11, 11 (was 7, 9, 11, 13); `--anchor-height` 32 at XS and 56 at L; `--timeline-lane` 32, 40, 44, 48. A product that places its own content by these tokens moves with them.
- **Buttons and controls** stand on the 4 px grid: heights 24, 32, 36, 40; insets 8, 8, 12, 16; an icon is as high as the text line; `IconButton` is a square of the button height (it is smaller at XS and L than before).
- **Fields and choices** have a control's measures; focus, working and error are a line in the field's lane and the hover edge is gone; rows have no surface at rest; `StatusList` is one line per fact without grey (`grey="all"` brings the grey block back).
- **A Stage has one text edge:** titles, headings, free text and buttons stand one `--control-inset` in; fields, rows, lists, tables and tiles stand on the block edge. A product that moved its own content to these edges by hand removes that. A heading directly in `StageSteps` or `StageDetail` takes the Inspector's size.
- **Cards** (a widget, a tile, a toast, a dialog, a floating layer) stand on `--surface-raised`: white in light, the one extra surface in dark. A card of your own that is white by hand should take the role.
- **Alert `info`** is no longer blue; **menus** show the row under the pointer by a surface, not by inverting; every **text button** takes the selected surface under the pointer.
- **GraphCanvas draws curved wires by default.** Pass `wireShape="angular"` to keep orthogonal ones. A screenshot test of a graph needs new baselines.
- **Table:** a tracked column shows its lines and progress only while it is `active`; the row grip's hit zone is 16 px (was 8).
- **Dark theme:** `data-theme="dark"` on `<html>` or any part of a page re-binds the roles. Colours that a product wrote by hand do not follow: use the roles. Danger words, lines and dots take `--text-danger` (the signal colour in light, a lighter red in dark).

## 3. New in 0.9: take what removes your workaround

- **Components:** `SearchField`, `NumberField`, `SegmentedControl`, `RowGroup`, `Stack`, `StatusGroup`; eleven data views for widgets (`WidgetShare` to `WidgetScatter`); `Tabs` with `onClose`.
- **Parts of the Lab, now in the package:** `PersonRow`, `ValueList`, `ShortcutField`; `ProgressRing`, `JobQueue` and `ring` on a Rail foot item; `ReviewPin`, `CommentThread`, `CommentList` with their types; `OrientationCube`; `PageStack`, `SegmentText`. A product that copied the Lab's versions takes these instead.
- **Props:** `Button` `icon`, `iconEnd`, `truncate`, `floating`; `TextField` `icon`, `unit`, `clearLabel`, `isPending`; `Select` `selectionMode="multiple"`; `Toast` `actionIcon`; `Player` `controls="inside"`, `loop`; `Timeline` `chosen`, `range`; `DataTable` `windowed`, `chosen`; `useMediaKeys` `onMarkIn`, `onMarkOut`.
- **GraphCanvas** takes `view`/`onView`, `onConnectEmpty`, `onInsert`, `onEnter`, `arrangeRequest`/`arrange`, `canDrop`/`onDropOnNode` and `GraphEdge.kind: 'reference'`. The canvas focuses itself on a press, the arrows move every chosen node, and two fingers pinch. Remove workarounds written for these (a `tabIndex` of -1, a camera kept by hand).
- **Agents:** [`docs/CATALOG.md`](CATALOG.md) lists every export with its props, generated from the types.

## Not checked in this release

Touch on a real device, a screen reader, and Safari beyond the behaviour tests (`npm run test:webkit`); the screenshots are Chromium's. Say so in your own notes if your product depends on one of them.
