import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync } from 'node:fs';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'web-package',
      closeBundle() {
        // The stylesheet is exported as web.css; the entry does not import it for a consumer.
        const index = 'dist/index.d.ts';
        writeFileSync(
          index,
          readFileSync(index, 'utf8').replace(/import ['"]\.\/web\.css['"];?\n/, ''),
        );
      },
    },
  ],
  build: {
    emptyOutDir: false,
    lib: {
      entry: { index: 'src/index.ts', web: 'src/web.ts' },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
      cssFileName: 'web',
    },
    rollupOptions: { external: [/^react(?:\/|$)/, /^react-dom(?:\/|$)/] },
  },
});
