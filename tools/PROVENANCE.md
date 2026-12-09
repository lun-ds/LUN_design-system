# Where the gate comes from

The gate (`npm run verify`, the link check, the licence check, the accessibility helper, the lint and format configuration) was first written for another project of the same author and copied here as plain files on 2026-11-15. Nothing is imported from that project at run time.

Dev dependency versions are exact and reviewed together: `@axe-core/playwright`, `@playwright/test`, `eslint`, `prettier`, `typescript-eslint`, `@eslint/js` (see `package.json`).
