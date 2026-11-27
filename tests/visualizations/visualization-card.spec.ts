import type { Chart } from '@datagouv/components-next'
import { test, expect } from '../base'
import { createChart, deleteVisualization, RESOURCE_ID } from './fixtures'

test.use({ allowedConsoleMessages: ['No match found for location with path "/design/chart"'] })

test.describe('chart cards', () => {
  const createdIds: Array<string> = []
  let histogramChart: Chart
  let privateLineChart: Chart

  test.beforeEach(async ({ page, request }) => {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    histogramChart = await createChart(request, {
      title: `Carte histogramme E2E ${uniqueSuffix}`,
      description: 'Histogramme de test pour la carte.',
      type: 'histogram',
      private: false,
      withImage: true,
    })
    createdIds.push(histogramChart.id)

    privateLineChart = await createChart(request, {
      title: `Carte courbe E2E ${uniqueSuffix}`,
      description: 'Courbe privée de test pour la carte.',
      type: 'line',
      private: true,
      withImage: false,
    })
    createdIds.push(privateLineChart.id)

    // /design/cards shows the 2 most recent charts of the whole DB, which tests running in
    // parallel keep changing: serve this test's own charts as that list instead.
    await page.route(url => url.pathname === '/api/1/visualizations/', route => route.fulfill({
      json: { data: [histogramChart, privateLineChart], page: 1, page_size: 2, total: 2, next_page: null, previous_page: null },
    }))
  })

  test.afterEach(async ({ request }) => {
    for (const id of createdIds.splice(0)) {
      await deleteVisualization(request, id)
    }
  })

  test('display title, owner, update date, views and description', async ({ page }) => {
    await page.goto('/design/cards')
    await page.waitForLoadState('networkidle')

    const histogramCard = page.locator('article').filter({ hasText: histogramChart.title })
    await expect(histogramCard).toBeVisible()
    const histogramLink = histogramCard.locator('h3 a')
    await expect(histogramLink).toBeVisible()
    await expect(histogramCard.getByText('Admin User')).toBeVisible()
    await expect(histogramCard.getByText('Mis à jour')).toBeVisible()
    await expect(histogramCard.getByText('0 vues', { exact: true })).toBeVisible()
    await expect(histogramCard.getByText('Histogramme de test pour la carte.')).toBeVisible()

    const lineCard = page.locator('article').filter({ hasText: privateLineChart.title })
    await expect(lineCard).toBeVisible()
    await expect(lineCard.getByText('0 vues', { exact: true })).toBeVisible()
  })

  test('with image displays an img, without image a placeholder', async ({ page }) => {
    await page.goto('/design/cards')
    await page.waitForLoadState('networkidle')

    const histogramCard = page.locator('article').filter({ hasText: histogramChart.title })
    await expect(histogramCard.locator('img')).toHaveCount(1)

    const lineCard = page.locator('article').filter({ hasText: privateLineChart.title })
    await expect(lineCard.locator('img')).toHaveCount(0)
    await expect(lineCard.getByRole('img', { name: privateLineChart.title })).toBeVisible()
  })

  test('title link points to the chart page', async ({ page }) => {
    await page.goto('/design/cards')
    await page.waitForLoadState('networkidle')

    const histogramCard = page.locator('article').filter({ hasText: histogramChart.title })
    const link = histogramCard.locator('h3 a')
    await expect(link).toHaveAttribute('href', /\/visualizations\/carte-histogramme-e2e-/)
  })

  test('private chart card displays a draft badge, public chart card does not', async ({ page }) => {
    await page.goto('/design/cards')
    await page.waitForLoadState('networkidle')

    const lineCard = page.locator('article').filter({ hasText: privateLineChart.title })
    await expect(lineCard.getByText('Brouillon', { exact: true })).toBeVisible()

    const histogramCard = page.locator('article').filter({ hasText: histogramChart.title })
    await expect(histogramCard.getByText('Brouillon', { exact: true })).toHaveCount(0)
  })

  test('shows the value of a key figure instead of an image', async ({ page }) => {
    const { x_axis: _x, y_axis: _y, series: _series, ...chartFields } = histogramChart as Chart & Record<string, unknown>
    const indicator = {
      ...chartFields,
      id: 'indicator-e2e',
      class: 'Indicator',
      title: `Chiffre clé E2E ${Date.now()}`,
      image: null,
      resource_id: RESOURCE_ID,
      column: 'Nombre de logements',
      aggregate: 'sum',
      filters: null,
      unit: 'logements',
      unit_position: 'suffix',
    }
    // Later routes win: this list replaces the one of beforeEach.
    await page.route(url => url.pathname === '/api/1/visualizations/', route => route.fulfill({
      json: { data: [indicator, histogramChart], page: 1, page_size: 2, total: 2, next_page: null, previous_page: null },
    }))
    await page.route('**/api/resources/*/data/*', route => route.fulfill({
      json: {
        data: [{ 'Nombre de logements__sum': 1234567 }],
        links: { profile: null, swagger: null, next: null, prev: null },
        meta: { page: 1, page_size: 1 },
      },
    }))

    await page.goto('/design/cards')

    const card = page.getByRole('article').filter({ hasText: indicator.title })
    await expect(card.getByTestId('indicator-value')).toHaveText(/^1\s234\s567\slogements$/)
    await expect(card.locator('img')).toHaveCount(0)
  })
})
