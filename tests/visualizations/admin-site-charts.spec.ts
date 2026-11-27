import type { BrowserContext } from '@playwright/test'
import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'
import { createChart, createIndicator, deleteChart, mockIndicatorData, setupAndSaveChart } from './fixtures'

test.describe('with charts', () => {
  // Each worker would create its own charts in beforeAll and overflow the 20 per page of the list.
  test.describe.configure({ mode: 'serial' })

  const createdIds: Array<string> = []
  let histogramChart: Awaited<ReturnType<typeof setupAndSaveChart>>
  let lineChart: Awaited<ReturnType<typeof setupAndSaveChart>>
  let privateChart: Awaited<ReturnType<typeof createChart>>
  let deletedChart: Awaited<ReturnType<typeof createChart>>
  let indicator: Awaited<ReturnType<typeof createIndicator>>
  let setupContext: BrowserContext
  let uniqueSuffix: string

  test.beforeAll(async ({ browser }) => {
    uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setupContext = await browser.newContext({ storageState: 'playwright/.auth/user.json' })
    const page = await setupContext.newPage()

    histogramChart = await setupAndSaveChart(page, {
      title: `Admin histogramme E2E ${uniqueSuffix}`,
      description: 'Histogramme public pour la liste admin.',
    })
    createdIds.push(histogramChart.id)

    lineChart = await setupAndSaveChart(page, {
      title: `Admin courbe E2E ${uniqueSuffix}`,
      description: 'Courbe publique pour la liste admin.',
      type: 'line',
    })
    createdIds.push(lineChart.id)

    // The configurator cannot set the private flag, so use the API for draft/deleted cases.
    privateChart = await createChart(setupContext.request, {
      title: `Admin brouillon E2E ${uniqueSuffix}`,
      type: 'histogram',
      private: true,
      withImage: false,
    })
    createdIds.push(privateChart.id)

    deletedChart = await createChart(setupContext.request, {
      title: `Admin supprimé E2E ${uniqueSuffix}`,
      type: 'histogram',
      private: true,
      withImage: false,
    })
    createdIds.push(deletedChart.id)
    await deleteChart(setupContext.request, deletedChart.id)

    indicator = await createIndicator(setupContext.request, { title: `Admin chiffre clé E2E ${uniqueSuffix}` })
    createdIds.push(indicator.id)
  })

  test.afterAll(async ({ request }) => {
    for (const id of createdIds) {
      await deleteChart(request, id)
    }
    await setupContext.close()
  })

  test.beforeEach(async ({ page }) => {
    await mockIndicatorData(page, {})
    await gotoHydrated(page, '/admin/site/visualizations')
  })

  test('lists chart cards with the total count', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /\d+ visualisations/ })).toBeVisible()
    for (const chart of [histogramChart, lineChart, privateChart, deletedChart]) {
      await expect(page.getByRole('link', { name: chart.title })).toBeVisible()
    }
    await expect(page.locator('article').filter({ hasText: histogramChart.title }).getByText('Admin User')).toBeVisible()
  })

  test('chart cards link to the admin edit page', async ({ page }) => {
    for (const chart of [histogramChart, lineChart, privateChart, deletedChart]) {
      await expect(page.getByRole('link', { name: chart.title })).toHaveAttribute('href', `/admin/beta/visualizations/${chart.id}`)
    }
  })

  test('chart cards display their type', async ({ page }) => {
    const card = page.locator('article').filter({ hasText: histogramChart.title })
    await expect(card.getByTestId('visualization-type-label')).toHaveText('Graphique')
  })

  test('private chart card displays a draft badge', async ({ page }) => {
    const card = page.locator('article').filter({ hasText: privateChart.title })
    await expect(card.getByText('Brouillon', { exact: true })).toBeVisible()
  })

  test('deleted chart card displays a deleted badge, taking precedence over the draft badge', async ({ page }) => {
    const card = page.locator('article').filter({ hasText: deletedChart.title })
    await expect(card.getByText('Supprimé', { exact: true })).toBeVisible()
    await expect(card.getByText('Brouillon', { exact: true })).toHaveCount(0)
  })

  test('filters the list by type', async ({ page }) => {
    const typeFilter = page.getByLabel('Type', { exact: true })
    const chartLabels = page.getByTestId('visualization-type-label').filter({ hasText: /^Graphique$/ })
    const request = page.waitForRequest(r => r.url().includes('/api/1/visualizations/') && r.url().includes('type=indicator'))
    await typeFilter.selectOption({ label: 'Chiffres clés' })
    await request
    await expect(chartLabels).toHaveCount(0)
    await expect(page.getByRole('link', { name: indicator.title })).toBeVisible()
    await typeFilter.selectOption({ label: 'Tous les types' })
    await expect(chartLabels.first()).toBeVisible()
  })

  test('labels the type of a key figure', async ({ page }) => {
    const request = page.waitForRequest(r => r.url().includes('/api/1/visualizations/') && r.url().includes('type=indicator'))
    await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Chiffres clés' })
    await request
    const card = page.locator('article').filter({ hasText: indicator.title })
    await expect(card.getByTestId('visualization-type-label')).toHaveText('Chiffre clé')
  })

  test('says when no visualization has the selected type', async ({ page }) => {
    await page.route(/\/api\/1\/visualizations\/\?.*type=indicator/, async (route) => {
      await route.fulfill({ json: { data: [], next_page: null, page: 1, page_size: 20, previous_page: null, total: 0 } })
    })
    const typeFilter = page.getByLabel('Type', { exact: true })
    await typeFilter.selectOption({ label: 'Chiffres clés' })
    await expect(page.getByText('Aucune visualisation de ce type.')).toBeVisible()
    await expect(page.getByText(`Il n'y a pas encore de visualisation sur le site`)).toHaveCount(0)
    await expect(typeFilter).toBeVisible()
  })
})
