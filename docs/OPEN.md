# Open work

What is known to be unfinished or unchecked. A point leaves this list when the gate proves it or a decision closes it. New points come in through an issue.

## Decisions that are proposed, not dated

- DK3: a lighter red for danger words, lines and dots in the dark theme ([decision list](decisions/LIST.md)).

## Components

- **Timeline and Player:** hiding and muting a track; the open language in the accent colour; zoom buttons and a timecode with frames in the transport; a cue list beside the Player.
- **DataTable:** placeholders as chips in a cell; row images and notes; paging; the place of a batch action in the Peek.
- **GraphCanvas:** the wheel over a node's own body should scroll that body; number fields inside a node are under 24 px (WCAG 2.5.8).
- **Web (`@lun-ds/web`, alpha):** radio, date, file and password fields; a list of its own for a select; a speed control, picture in picture and chapters for the video; a dark theme.
- **SmartHome and device parts** (plan drawing, plan canvas, widget, toggle, slider): shown in the identity as reference prototypes, not in a package.
- **Identity:** decks 11, 12, 13 (the do sides), 17 and 18 show photographs of the packages, taken one specimen at a time (`scene` in the gallery). Still drawn by hand, because no package holds them: the device and OS concepts of deck 02 (pull and depth), the phone and sheet drawings of deck 11, the don't sides of deck 13 and the three media of deck 16. Deck 06 waits for photographs of materials.
- **Gallery Lab:** some Lab pages import the package's source and its build side by side; the Lab has no dark mode; a few pages carry stand-ins and raw px in inline styles.

## Not checked

- Firefox and Safari beyond the behaviour tests (`npm run test:webkit`); the screenshots are Chromium's on macOS and are compared with no tolerance, so they pass on macOS only.
- Touch on a real device, including the pinch in the graph, the header's hiding on iOS and the video's full screen on iOS.
- A showreel without its pause button does not meet WCAG 2.2.2 by itself; that is the site's to answer.
- A screen reader on the shell, the showreel, the tabs and the video transport.
- An independent review of the shell, the Stage templates, the graph editing and the parts that came from the Lab.
- The full gate under load: in several full runs one or two browser tests timed out (a different one each time, the video's transport among them) and passed when run alone. The tests that depend on real time need a look.
- Windows: the consumer check (`npm run check:consumer`) fails to resolve its test project there.

## Version 1

Version 1 is reached when every point of "Version 1" in the [plan](PLAN.md) is proven by a checked list.
