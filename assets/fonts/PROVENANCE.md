# Font provenance

DINish, normal width, Regular, Medium and SemiBold (400, 500, 600). Chosen 2026-11-16 (T1, brief 14, brief 15).

- Source: https://github.com/playbeing/dinish, release tag `v4.007` (2025-11-03), asset `dinish-woff2.zip`.
- Licence: SIL Open Font License 1.1, "The DINish Project Authors". `dinish-OFL.txt` is `OFL.txt` of the repository at the tag. Each file's `name` table names the same licence (nameID 13, 14).
- Not used: Bold, Light, Heavy, Black, Condensed, Expanded, italics, the variable file. Scripts DINish does not cover use the operating system's fonts (LUN-3.10); nothing is loaded from a remote URL.
- The same files are in `packages/ui/src/assets/fonts/` and are built into `@lun-ds/tokens` (`dist/fonts/`) and `@lun-ds/ui` (`dist/licenses/`).

```
37b7aba2f32938ac2f80b421e8401b9cf5a9c23f239c154faff3aa3a0b5e3914  DINish-Regular.woff2
7a1ce5db88508fdb26e34bfb6d5cb44d8c9982f1b00bf7f1ceaeb10611507856  DINish-Medium.woff2
895b0d8ec3cb16a1d3a8b0dc9f97737b7c1baad4d0a93c811f50299687907e03  DINish-SemiBold.woff2
b3a684e797eb0b99df2017409ceb95771ff7411743e086b0eeeeb48ad84e85e5  dinish-OFL.txt
```

The upstream zip has SHA-256 `b5a736cb31ca0425f181d8e75bef90004c2e7ca6d75ddd7ae4e9ea036f82b91c`. Schibsted Grotesk is no longer shipped; the typeface comparison keeps its own dev copies (`gallery/typefaces/`).
