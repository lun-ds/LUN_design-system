# 09 · Motion

<!-- tokens:begin motion-tokens -->
| token | value | use |
|---|---|---|
| `--ease-std` | cubic-bezier(.2,0,0,1) | default |
| `--ease-in` | cubic-bezier(0,0,0,1) | entrance |
| `--ease-out` | cubic-bezier(.3,0,1,1) | exit past an edge |
| `--dur-state` | 120ms | state feedback (toggle, press) |
| `--dur-reveal` | 220ms | reveal / disclosure |
| `--dur-panel` | 300ms | panel, layer change, camera move |
| `--dur-dwell` | 300ms | rest on an icon before what is behind it shows (the dwell line fills in this time) |
| `--dur-leave` | 300ms | leaving an opened shell part, before it closes |
<!-- tokens:end motion-tokens -->

## Camera (PlanCanvas)

`PlanCanvas` is a reference prototype that is in no package yet; these values are the intent for a camera over a plan.
- Room click = 300ms interpolated move into the same 2D plan.
- Drag pans, wheel zooms around the pointer, pinch zooms+pans — direct, without easing.
- **LUN-9.1** Releasing a drag/pinch MUST NOT select a room or device.
- **LUN-9.2** Opening/closing an actor panel MUST NOT change the camera.
- Keyboard: Tab/Enter rooms, arrows pan, +/- zoom, Home fits, Escape closes panel then room.

## Rules
- **LUN-9.3** E-Ink and `prefers-reduced-motion`: NO animation; same end state instantly.
- **LUN-9.4** NEVER overshoot, bounce, spring.
- **LUN-9.5** NEVER loops or ambient motion. The exceptions are named here, and there are no others: the loading indicator and the line or sign of a running action (LUN-17.28, LUN-17.30); a content visualization that moves as LUN-9.10 allows; and the showreel of a website, which advances, begins again and can always be paused (LUN-18.7).
- **LUN-9.6** NEVER decorative entrance animations on page load.
- **LUN-9.7** The line that joins the steps of a flow (LUN-11.64, LUN-12.23) fills once, when a step becomes done, in `--dur-panel` with `--ease-std`. That is a state transition, not ambient motion: never a loop, pulse or running dot, and no reverse animation when a step is reopened. (F1)
- **LUN-9.8** The line that shows a dwell (LUN-12.24) fills once, from top to bottom, evenly (linear), in `--dur-dwell`, in the line lane (LUN-17.28) at the outer side of the icon: right in the Peek, left in the Rail. It is two line widths wide, its track 25 % of the ink. Leaving the icon takes it away at once: it never runs back and never loops, as LUN-9.7. (S1)
- **LUN-9.9** The shell's panels move once and stay still. The Peek's card grows in `--dur-panel` and goes back in `--dur-reveal`, and the Workspace follows it. What the card holds resolves by opacity in `--dur-reveal`, starting `--dur-state` after the card. NEVER a slide of the content (LUN-9.4). (S8)
- **LUN-9.10** A quiet visualization of content (a globe of the places in a project, a model turning slowly) MAY move on its own while its view is visible: slow, even (linear), without a jolt, and only as long as it serves what it shows. It stops when its view leaves the screen or the window is in the background, and a switch beside it stops it. Under reduced motion and on E-Ink it stands still (LUN-9.3). NEVER decoration, a pulse, or motion to catch attention (LUN-9.5). (M1)
