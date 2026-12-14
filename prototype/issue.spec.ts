// PROTOTYPE pages-playlists : captures pour l’issue, dans docs/prototype/issue/.
// Sans le badge des outils de développement de Nuxt, et coupées avant le pied de page.
// Lancer : BASE_URL=http://127.0.0.1:3004 pnpm exec playwright test --config prototype/playwright.config.ts issue
import { test, expect, type Page } from '@playwright/test'

const DIR = 'docs/prototype/issue'
const POITIERS = '54da1f52c751df59f7467389'
const PUBLIC_URL = '/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire-k4m9x2'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('proto-reset')) {
      localStorage.removeItem('proto-pages-v1')
      sessionStorage.setItem('proto-reset', '1')
    }
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = '#nuxt-devtools-container, nuxt-devtools-inspect-panel, #vue-tracer-overlay { display: none !important }'
      document.head.append(style)
    })
  })
})

async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(500)
}

// Pleine page, arrêtée au bloc de la lettre d’information qui précède le pied de page
async function captureContent(page: Page, name: string) {
  await settle(page)
  const bottom = await page.evaluate(() => {
    const heading = [...document.querySelectorAll('h2, h3, p, div')].find(e => e.textContent?.trim().startsWith('Abonnez-vous à notre lettre'))
    let el = heading as HTMLElement | null
    while (el?.parentElement && el.parentElement.offsetWidth < document.body.offsetWidth - 20) el = el.parentElement
    return el ? el.getBoundingClientRect().top + window.scrollY : document.body.scrollHeight
  })
  await page.screenshot({ path: `${DIR}/${name}.png`, fullPage: true, clip: { x: 0, y: 0, width: 1280, height: Math.ceil(bottom) } })
}

async function captureTop(page: Page, name: string) {
  await settle(page)
  await page.screenshot({ path: `${DIR}/${name}.png` })
}

async function choose(page: Page, label: string) {
  await page.goto('/prototype')
  await page.getByLabel('Je suis membre de…').selectOption({ label })
  await page.waitForLoadState('networkidle')
}

test('captures visiteur', async ({ page }) => {
  await choose(page, 'Aucune organisation (visiteur)')
  await page.goto('/organizations/grand-poitiers-open-data/pages')
  await expect(page.getByText('1 page', { exact: true })).toBeVisible()
  await captureContent(page, '01-onglet-pages-organisation')

  await page.goto(PUBLIC_URL)
  await expect(page.getByTestId('bloc-DatasetBloc')).toHaveCount(4)
  await captureContent(page, '02-page-publique')
})

test('captures membre', async ({ page }) => {
  await choose(page, 'Grand Poitiers Open Data')
  await page.goto(PUBLIC_URL)
  await expect(page.getByTestId('page-mode-switch')).toBeVisible()
  await captureContent(page, '03-page-vue-par-un-membre')

  await page.getByTestId('page-mode-switch').getByRole('button', { name: 'Modifier' }).click()
  await expect(page.locator('[data-blocs-save-bar]')).toBeVisible()
  await page.mouse.move(0, 0)
  await captureTop(page, '04-page-en-edition')

  await page.goto(`/prototype/organizations/${POITIERS}/pages`)
  await expect(page.getByRole('heading', { name: 'Pages', level: 1 })).toBeVisible()
  await captureContent(page, '05-liste-des-pages-administration')

  await page.goto(`/prototype/organizations/${POITIERS}/pages/new`)
  await expect(page.getByRole('heading', { name: 'Nouvelle page' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Titre *', exact: true }).fill('Les bureaux de vote de Grand Poitiers')
  await page.keyboard.press('Tab')
  await page.getByRole('heading', { name: 'Nouvelle page' }).click()
  await captureContent(page, '06-creation-page')

  await page.goto(`/prototype/organizations/${POITIERS}/pages/proto-page-municipales-poitiers`)
  await expect(page.getByRole('heading', { name: 'Paramètres de la page', level: 1 })).toBeVisible()
  await captureContent(page, '07-parametres-page')
})
