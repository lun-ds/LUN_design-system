# 02 · Interaction

The screen implementation of the foundation (01-foundation.md): pull and depth turns ACCESS into a gesture (closed, peek, full) and DURATION into layers that close again.

**LUN-2.1** A physical product NEVER has to use pull and depth to be LUN; it implements access through grips, latches and lids (06-material.md).

## Posture
LUN is an interface language that spares attention. It deliberately shows less than it could. Calm outranks information density. An element that cannot prove it is needed right now is removed. LUN does not minimise things; it minimises unnecessary presence. The foundation (five principles, Presence → Access → Duration, Access Point) is in 01-foundation.md; this chapter is the interaction posture that stands beside it.

## Information has a moment
Before adding any area, answer:
1. What is the person trying to do right now?
2. Which information enables the next step?
3. Which detail can wait for a deliberate choice?

## Layers
Navigation moves from context to action. SmartHome example: house → room → actor. These are information levels, not fixed zoom stops.

## Working rules
- **LUN-2.2** MUST reduce by timing: an access stays visible while its content stays closed.
- **LUN-2.3** MUST have one leading element per view and per section.
- **LUN-2.4** MUST treat color as an exception.
- **LUN-2.5** MUST use motion only to explain input, state or a layer change. The few things that may move otherwise are named in LUN-9.5, and there are no others.
- **LUN-2.6** NEVER show a capability, device or geometry that does not exist.
- **LUN-2.7** Empty space is not a substitute for deciding what to show.

## Pull and depth (origin: LUN OS)
LUN began as an operating system. This idea carries into every medium: what the person needs is one pull away, in two depths, and the interface always says where they are.

- **LUN-2.8** TWO DEPTHS: a layer opens in peek (74 % of the width, the screen behind stays readable) and in full (100 %, the next layer). Closed, peek, full: nothing else.
- **LUN-2.9** FOUR EDGES, ONE JOB EACH: left = what I can do, without a detour through an app, pulled further = apps. Right = what this screen allows, pulled further = settings and what is open. Top = what happened (notifications, one level). Bottom = back home.
- **LUN-2.10** COMPASS: the search anchor names the current layer with its label and a category dot, changes its placeholder with it, and searches only that layer. Typing on the home screen goes to the apps.
- TAP AND HOLD: a tap reveals more in place; a second tap puts it away. Holding 450 ms opens the app; a 2 px line fills while holding. On a list row, holding opens its manage menu in the Context layer.
- **LUN-2.11** FEEL, calm and bodily: the layer follows the finger, settles at the nearest depth on release (below half of peek closes, past 45 % beyond peek goes full), 300 ms on one curve, nothing jumps or bounces. Reduced motion and E-Ink change at once; the depths stay.
- ACROSS MEDIA: the depths stay, the gesture changes. Mobile: pull from the edge. Wall panel: drag or tap the edge, glides 300 ms. E-Ink panel: tap the edge, switches at once.
- Reference implementation: templates/os/lun-os.html.

### Touch and other surfaces
- Touch is the native surface: the edge is felt, the finger is the handle, gestures (pull, hold) carry the interaction.
- **LUN-2.12** Every other surface (pointer, keyboard, fixed panel, E-Ink) shows a visible handle on the edge (28 px wide, at least 44 px tall target) and gives every gesture a second way. **LUN-2.13** A gesture is never the only way.
- Pointer: drag the handle or click it (click again for full width), Escape or click outside closes, press and hold works as on touch.
- Keyboard: arrow keys pull (right = functions, left = context, down = notifications, up = home), Tab reaches the handles, Enter activates, Escape closes. A held action has a visible "open" action (proposal, not in the reference OS).
- Fixed panel and E-Ink: tap the handle to step closed, peek, full, closed; the change is instant on E-Ink; a revealed item shows an Open button instead of a hold (proposal, not in the reference OS).

## Two models
Pull and depth: touch and small surfaces; what is needed comes when it is needed, then goes. Rail and Peek (12-shell.md): full-scale software with a pointer; some information must stay in view while working and pulling at every step gets in the way. Both implement ACCESS (visible handle, closed content) and DURATION (layers that close again).

**LUN-2.14** The kit chooses one model; NEVER mix both in one view. Desktop software uses Rail and Peek and follows the desktop profile (17-desktop-profile.md).
