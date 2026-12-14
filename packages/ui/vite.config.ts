import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'token-export',
      closeBundle() {
        writeFileSync(
          'dist/index.d.ts',
          readFileSync('dist/index.d.ts', 'utf8').replace(/import ['"]\.\/base\.css['"];?\n/, ''),
        );
        copyFileSync('src/tokens.css', 'dist/tokens.css');
        // A fresh folder, so a licence of something no longer bundled never ships (Iconoir left).
        rmSync('dist/licenses', { recursive: true, force: true });
        mkdirSync('dist/licenses', { recursive: true });
        copyFileSync('src/assets/fonts/dinish-OFL.txt', 'dist/licenses/dinish-OFL.txt');
        copyFileSync('src/assets/tabler/LICENSE', 'dist/licenses/Tabler-Icons-LICENSE.txt');
      },
    },
  ],
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'lun-ui', cssFileName: 'lun-ui' },
    rollupOptions: {
      external: [
        /^react(?:\/|$)/,
        /^react-dom(?:\/|$)/,
        /^react-aria-components(?:\/|$)/,
        /^@codemirror\//,
        /^@lezer\//,
      ],
    },
  },
});
