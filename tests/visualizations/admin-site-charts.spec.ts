import type { BrowserContext } from '@playwright/test'
import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'
import { createChart, createIndicator, deleteVisualization, mockIndicatorData, setupAndSaveChart } from './fixtures'

function listRequestOfClass(url: string, visualizationClass: string): boolean {
  const { pathname, searchParams } = new URL(url)
  return pathname.endsWith('/api/1/visualizations/') && searchParams.get('class') === visualizationClass
}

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
    await deleteVisualization(setupContext.request, deletedChart.id)

    indicator = await createIndicator(setupContext.request, { title: `Admin chiffre clé E2E ${uniqueSuffix}` })
    createdIds.push(indicator.id)
  })

  test.afterAll(async ({ request }) => {
    for (const id of createdIds) {
      await deleteVisualization(request, id)
    }
    await setupContext.close()
  })

  test.beforeEach(async ({ page }) => {
    await page.route(url => url.pathname === '/api/1/visualizations/', async (route) => {
      const url = new URL(route.request().url())
      url.searchParams.set('page_size', '100')
      await route.continue({ url: url.href })
    })
    await mockIndicatorData(page, {})
    // Other spec files create visualizations meanwhile: a client-side load lets the wider page above keep this suite's ones listed.
    await gotoHydrated(page, '/admin/site/topics')
    const listResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/api/1/visualizations/')
    await page.evaluate(() => window.useNuxtApp!().$router.push('/admin/site/visualizations'))
    await listResponse
    await page.waitForLoadState('networkidle')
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

  test('filters the list on the key figures class', async ({ page }) => {
    const typeFilter = page.getByLabel('Type', { exact: true })
    const chartLabels = page.getByTestId('visualization-type-label').filter({ hasText: /^Graphique$/ })
    const request = page.waitForRequest(r => listRequestOfClass(r.url(), 'Indicator'))
    await typeFilter.selectOption({ label: 'Chiffres clés' })
    await request
    await expect(chartLabels).toHaveCount(0)
    await expect(page.getByRole('link', { name: indicator.title })).toBeVisible()
    const allRequest = page.waitForRequest(r => r.url().includes('/api/1/visualizations/') && !new URL(r.url()).searchParams.has('class'))
    await typeFilter.selectOption({ label: 'Tous les types' })
    await allRequest
    await expect(chartLabels.first()).toBeVisible()
  })

  test('filters the list on the charts class', async ({ page }) => {
    const request = page.waitForRequest(r => listRequestOfClass(r.url(), 'Chart'))
    await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Graphiques' })
    await request
    await expect(page.getByRole('link', { name: histogramChart.title })).toBeVisible()
    await expect(page.getByTestId('visualization-type-label').filter({ hasText: /^Chiffre clé$/ })).toHaveCount(0)
  })

  test('labels the type of a key figure', async ({ page }) => {
    const request = page.waitForRequest(r => listRequestOfClass(r.url(), 'Indicator'))
    await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Chiffres clés' })
    await request
    const card = page.locator('article').filter({ hasText: indicator.title })
    await expect(card.getByTestId('visualization-type-label')).toHaveText('Chiffre clé')
  })

  test('says when no visualization has the selected type', async ({ page }) => {
    await page.route(url => listRequestOfClass(url.href, 'Indicator'), async (route) => {
      await route.fulfill({ json: { data: [], next_page: null, page: 1, page_size: 20, previous_page: null, total: 0 } })
    })
    const typeFilter = page.getByLabel('Type', { exact: true })
    await typeFilter.selectOption({ label: 'Chiffres clés' })
    await expect(page.getByText('Aucune visualisation de ce type.')).toBeVisible()
    await expect(page.getByText(`Il n'y a pas encore de visualisation sur le site`)).toHaveCount(0)
    await expect(typeFilter).toBeVisible()
  })
})
