# 16 · Proof

Test of the system: design one problem in three media. If all three are clearly LUN while looking entirely different, the system works.

Problem: a filter needs replacing.

| stage | smart home UI (ventilation) | physical device (air purifier) | machine HMI (production unit) |
|---|---|---|---|
| at rest | ventilation at its place, no filter state | closed calm surface, lid readable as seam with grip recess | "Ready." |
| presence | one mark at the ventilation in its room, nowhere else | small light next to the lid it concerns | cause and next action only: "Filter 2 · replace" |
| access | tap shows filter type, how to replace, where to order | lid opens by hand, filter out without tool | service detail behind the service access point |
| duration | mark disappears once replaced | light off when the new filter is seated | entry moves to the service log, display returns to "Ready." |

Presence, access and duration are decided once; each medium expresses them its own way.

## A rule, three media
Rule: after sunset, if someone is home, the living room light goes to 40 %.
- Pointer: canvas (trigger → condition → action), opened from the rule to build or repair.
- Touch: three lines (when / if / then), each opens its settings in place.
- Panel / E-Ink: one sentence, read only ("Evening light · active · last 21:40").
