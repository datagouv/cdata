// PROTOTYPE pages-playlists : une capture par écran, dans docs/prototype/captures/.
import { test, expect, type Page } from '@playwright/test'

const CAPTURES = 'docs/prototype/captures'

async function capture(page: Page, name: string) {
  await page.screenshot({ path: `${CAPTURES}/${name}.png`, fullPage: true })
}

test.beforeEach(async ({ page }) => {
  // Chaque capture part des fixtures, sans les modifications de démo.
  await page.addInitScript(() => localStorage.removeItem('proto-pages-playlists-v1'))
})

test('01 page publique d’une playlist', async ({ page }) => {
  await page.goto('/organizations/ministere-de-linterieur/playlists/elections')
  await expect(page.getByRole('heading', { name: 'Élections', level: 2 })).toBeVisible()
  await expect(page.getByText('Résultats des élections municipales 2026')).toBeVisible()
  await page.getByRole('heading', { name: 'Élections', level: 2 }).scrollIntoViewIfNeeded()
  await capture(page, '01-playlist-publique')
})

test('02 « Présent dans… » sur la fiche d’un jeu de l’Insee', async ({ page }) => {
  await page.goto('/datasets/caracteristiques-du-corps-electoral')
  const presentIn = page.locator('dt', { hasText: 'Présent dans' })
  await expect(presentIn).toBeVisible()
  await expect(page.getByRole('link', { name: 'Élections', exact: true })).toBeVisible()
  await capture(page, '02-present-dans-fiche')
})

test('02 bis aucune playlist en brouillon dans le lien inverse (RG-5)', async ({ page }) => {
  // Ce jeu de Grand Poitiers n’est que dans une playlist en brouillon.
  await page.goto('/datasets/60d949d479c0e922e65a2e40')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Attendre l’hydratation : le bloc est rendu côté client seulement.
  await page.waitForLoadState('networkidle')
  await expect(page.locator('dt', { hasText: 'Présent dans' })).toHaveCount(0)
})
