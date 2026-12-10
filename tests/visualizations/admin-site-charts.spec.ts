import type { BrowserContext, Page } from '@playwright/test'
import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'
import { createChart, createIndicator, deleteVisualization, mockIndicatorData, setupAndSaveChart } from './fixtures'

function isListRequest(url: string): boolean {
  return new URL(url).pathname === '/api/1/visualizations/'
}

function isListRequestOfType(url: string, visualizationType: string | null): boolean {
  return isListRequest(url) && new URL(url).searchParams.get('type') === visualizationType
}

async function openListClientSide(page: Page, path: string) {
  // Other spec files create visualizations meanwhile: a client-side load lets the wider page of beforeEach keep this suite's ones listed.
  await gotoHydrated(page, '/admin/site/topics')
  const listResponse = page.waitForResponse(response => isListRequest(response.url()))
  await page.evaluate(to => window.useNuxtApp!().$router.push(to), path)
  await listResponse
  await page.waitForLoadState('networkidle')
}

test.describe('with visualizations', () => {
  // Each worker would create its own visualizations in beforeAll and overflow the 20 per page of the list.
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

    indicator = await createIndicator(setupContext.request, { title: `Admin indicateur E2E ${uniqueSuffix}` })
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
    await openListClientSide(page, '/admin/site/visualizations')
  })

  test('lists visualization cards with the total count', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /\d+ visualisations/ })).toBeVisible()
    for (const visualization of [histogramChart, lineChart, privateChart, deletedChart, indicator]) {
      await expect(page.getByRole('link', { name: visualization.title })).toBeVisible()
    }
    await expect(page.locator('article').filter({ hasText: histogramChart.title }).getByText('Admin User')).toBeVisible()
  })

  test('visualization cards link to the admin edit page', async ({ page }) => {
    for (const visualization of [histogramChart, lineChart, privateChart, deletedChart, indicator]) {
      await expect(page.getByRole('link', { name: visualization.title })).toHaveAttribute('href', `/admin/beta/visualizations/${visualization.id}`)
    }
  })

  test('visualization cards display their type', async ({ page }) => {
    await expect(page.locator('article').filter({ hasText: histogramChart.title }).getByTestId('visualization-type-label')).toHaveText('Graphique')
    await expect(page.locator('article').filter({ hasText: indicator.title }).getByTestId('visualization-type-label')).toHaveText('Indicateur')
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

  test('filters the list on the indicators, in the URL too, and back on every type', async ({ page }) => {
    const typeFilter = page.getByLabel('Type', { exact: true })
    const chartLabels = page.getByTestId('visualization-type-label').filter({ hasText: /^Graphique$/ })
    const request = page.waitForRequest(r => isListRequestOfType(r.url(), 'Indicator'))
    await typeFilter.selectOption({ label: 'Indicateurs' })
    await request
    await expect(page).toHaveURL(/\/admin\/site\/visualizations\?type=Indicator$/)
    await expect(chartLabels).toHaveCount(0)
    await expect(page.getByRole('link', { name: indicator.title })).toBeVisible()

    const allRequest = page.waitForRequest(r => isListRequestOfType(r.url(), null))
    await typeFilter.selectOption({ label: 'Tous les types' })
    await allRequest
    await expect(page).toHaveURL(/\/admin\/site\/visualizations$/)
    await expect(chartLabels.first()).toBeVisible()
  })

  test('filters the list on the charts', async ({ page }) => {
    const request = page.waitForRequest(r => isListRequestOfType(r.url(), 'Chart'))
    await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Graphiques' })
    await request
    await expect(page).toHaveURL(/\?type=Chart$/)
    await expect(page.getByRole('link', { name: histogramChart.title })).toBeVisible()
    await expect(page.getByTestId('visualization-type-label').filter({ hasText: /^Indicateur$/ })).toHaveCount(0)
  })

  test('opens filtered from a deep link, rendered by the server', async ({ page }) => {
    await gotoHydrated(page, '/admin/site/visualizations?type=Indicator')
    await expect(page.getByLabel('Type', { exact: true })).toHaveValue('Indicator')
    await expect(page.getByTestId('visualization-type-label').filter({ hasText: /^Graphique$/ })).toHaveCount(0)
    await expect(page.getByRole('link', { name: indicator.title })).toBeVisible()
    await expect(page.getByRole('link', { name: histogramChart.title })).toHaveCount(0)
  })

  test('lists every type for a type it does not know', async ({ page }) => {
    const request = page.waitForRequest(r => isListRequestOfType(r.url(), null))
    await openListClientSide(page, '/admin/site/visualizations?type=Map')
    await request
    await expect(page.getByLabel('Type', { exact: true })).toHaveValue('')
    await expect(page.getByRole('link', { name: histogramChart.title })).toBeVisible()
  })

  test('the back button returns to the previous filter, and to the filtered list from a card', async ({ page }) => {
    const typeFilter = page.getByLabel('Type', { exact: true })
    await typeFilter.selectOption({ label: 'Graphiques' })
    await expect(page).toHaveURL(/\?type=Chart$/)
    await typeFilter.selectOption({ label: 'Indicateurs' })
    await expect(page).toHaveURL(/\?type=Indicator$/)

    await page.goBack()
    await expect(page).toHaveURL(/\?type=Chart$/)
    await expect(typeFilter).toHaveValue('Chart')

    await page.getByRole('link', { name: histogramChart.title }).click()
    await expect(page).toHaveURL(`/admin/beta/visualizations/${histogramChart.id}`)
    await page.goBack()
    await expect(page).toHaveURL(/\/admin\/site\/visualizations\?type=Chart$/)
    await expect(typeFilter).toHaveValue('Chart')
    await expect(page.getByRole('link', { name: histogramChart.title })).toBeVisible()
  })

  test('says when no visualization has the selected type', async ({ page }) => {
    await page.route(url => isListRequestOfType(url.href, 'Indicator'), async (route) => {
      await route.fulfill({ json: { data: [], next_page: null, page: 1, page_size: 20, previous_page: null, total: 0 } })
    })
    const typeFilter = page.getByLabel('Type', { exact: true })
    await typeFilter.selectOption({ label: 'Indicateurs' })
    await expect(page.getByText('Aucune visualisation de ce type.')).toBeVisible()
    await expect(page.getByText(`Il n'y a pas encore de visualisation sur le site`)).toHaveCount(0)
    await expect(typeFilter).toBeVisible()
  })
})

test('the publish menu and the admin menu lead to the visualization URLs', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Publier sur data.gouv.fr' }).click()
  await expect(page.getByRole('link', { name: 'Une visualisation' })).toHaveAttribute('href', '/admin/beta/visualization')

  await page.goto('/admin/site/topics')
  await expect(page.getByRole('link', { name: 'Visualisations', exact: true })).toHaveAttribute('href', '/admin/site/visualizations')
})
