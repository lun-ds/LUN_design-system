# The identity of LUN

The chapters of `ai/` as slides, for people. The rules are in `ai/`; a deck never states a rule that a chapter does not hold.

- `html/`: the eighteen decks as web pages. Open one in a browser; the arrow keys step through the slides, `G` shows the grid. They load nothing from another server.
- `pdf/`: the same decks as PDF, one slide to a page of 1920 by 1080 px.

The pictures in `html/img` are photographs of the current packages, taken from the gallery (`npm run identity:shots`). The pictures in `html/img/ref` are the reference prototypes in which the language was first tried; they are not shipped and are marked so on their slides.

After a deck or a component changes: `npm run identity:shots`, then `npm run identity:pdf`. `npm run check:identity` fails when a deck loads from outside the repository, names a file that is not there, or has no current PDF.
