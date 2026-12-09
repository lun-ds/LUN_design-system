# @lun-ds/web: alpha

LUN for websites (chapter 18 of the rules): CSS and a markup contract, with a React binding. A server that renders HTML without React uses the same look and the same markup.

| Part               | What it is                                                                                                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `web.css`          | The look: classes with the prefix `lun-`, state in attributes, every value a token of `@lun-ds/tokens` (the core and `density.css`, the desktop's px system, LUN-18.5). No inline style.                                                                                     |
| `contract/*.html`  | One fixture per component and state: the elements, classes, attributes and ARIA that a binding writes. The fixture is the specification.                                                                                                                                     |
| `contract/compare` | `sameMarkup(actual, expected)`: the comparator. Order of attributes and classes, whitespace and comments do not count.                                                                                                                                                       |
| `@lun-ds/web`      | The React binding: `Button`, `Breadcrumb`, `Pagination`, `ProjectCard`, `SiteFooter`, `SiteHeader`, `TextField`, `Select`, `Checkbox`, `SearchField`, `Section`, `Hero`, `Showreel`, `Article`, `Quote`, `Figure`, `Tags`, `Tabs`, `Video`. It renders the fixtures' markup. |

```js
import '@lun-ds/tokens/styles.css';
import '@lun-ds/tokens/density.css'; // the px system: M by default, data-density for another size
import '@lun-ds/web/web.css';
import { SiteHeader, SiteFooter } from '@lun-ds/web';
```

A site without React links `web.css` and writes the fixture's HTML from its own templates. To keep a template honest, compare what it renders with the fixture:

```js
import { sameMarkup } from '@lun-ds/web/contract/compare';
import fixture from '@lun-ds/web/contract/breadcrumb.html'; // or read the file
const { same, difference } = sameMarkup(renderedHtml, fixtureHtml);
```

## What the contract holds

- Native first (LUN-18.3): a link is `<a>`, an action `<button>`. The header's menu is a `popover` that its two buttons open and close with no script; a project card is one link whose words are always shown.
- Sizes are the desktop's (LUN-18.5): a button has no `size`; put it in an element with `data-density="l"` for the large one.
- Icons are inline SVG from the Tabler set, in `currentColor` (LUN-18.4); the package carries only the icons it draws (`npm run web:icons`).
- Nothing is disabled (LUN-13): a pagination has no step back on its first page.
- A changed fixture is a breaking change (LUN-18.2).

## Changes from the kit version (0.8)

The five components were the kit's, with inline styles and an Iconoir font. Now: `Button` is new; `SiteHeader` lost `behavior`, `collapsed`, `contained`, `defaultOpen`, `scrollTarget`, `onNavigate` (its scroll behaviour is `scroll`, LUN-18.8); `SiteFooter` lost `brandSize`; `ProjectCard` lost `open`, `defaultOpen`, `onToggle`, `imagePosition` and takes `ratio` as `'4-5' | '1-1' | '3-2' | '16-9'`; `Pagination` renders links (`href`) and `onChange` is optional; no component takes `style`; `Breadcrumb` `onNavigate` is gone.

Not checked: Safari and Firefox beyond the behaviour the browser's `popover` gives, a screen reader, touch.
