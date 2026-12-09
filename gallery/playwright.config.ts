import { defineConfig } from '@playwright/test';

// The gallery is the fixture
// of every test; baselines live in the repository, so Git records who accepted which look.
export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  globalSetup: './test-support/warm-up.ts',
  snapshotPathTemplate: '{testDir}/../baseline/{arg}{ext}',
  // No tolerance: the default threshold let 2 px of a corner and a faint surface pass.
  expect: { toHaveScreenshot: { maxDiffPixels: 0, threshold: 0 } },
  reporter: [['list'], ['./test-support/status-reporter.mjs']],
  use: {
    baseURL: 'http://127.0.0.1:5199',
    browserName: 'chromium',
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
    // The desktop profile has no dark, and motion is off: a picture must not depend on timing.
    reducedMotion: 'reduce',
    // Keep baselines independent of GPU differences. The 3D Lab has a Canvas fallback.
    launchOptions: { args: ['--disable-webgl', '--disable-3d-apis', '--disable-gpu'] },
  },
  webServer: {
    command: 'npm run gallery',
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
