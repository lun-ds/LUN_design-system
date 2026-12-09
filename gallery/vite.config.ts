import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// The gallery is a dev page, not a package: it is never built for release or published.
// Entries, because the core tokens of the alpha packages and the desktop tokens of
// @lun-ds/ui both define the same custom properties and must not share a page.
const here = import.meta.dirname;
export default defineConfig({
  root: here,
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5199, strictPort: true },
  build: {
    rollupOptions: {
      input: ['index', 'shell', 'lab', 'stages', 'graph', 'video', 'table', 'web'].map((name) =>
        resolve(here, `${name}.html`),
      ),
    },
  },
});
