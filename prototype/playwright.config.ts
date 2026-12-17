// PROTOTYPE pages-playlists : captures d’écran du prototype, sans authentification.
// Serveur lancé à part : pnpm run dev --host 127.0.0.1 --port 3004
// Lancer : pnpm exec playwright test --config prototype/playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: /(captures|issue)\.spec\.ts/,
  timeout: 90_000,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    // Chrome installé sur le poste : évite de télécharger le navigateur de Playwright.
    channel: 'chrome',
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3004',
    locale: 'fr-FR',
    viewport: { width: 1280, height: 900 },
  },
})
