import { test, expect } from '../base'
import { createChart, createIndicator, deleteVisualization } from './fixtures'

test('the edit page of a chart opens it in the chart editor', async ({ page }) => {
  const chart = await createChart(page.request, { title: `Edit page chart ${Date.now()}` })
  try {
    await page.goto(`/admin/beta/visualizations/${chart.id}`)

    await expect(page.getByLabel('Titre')).toHaveValue(chart.title)
    await expect(page.getByTestId('visualization-unsupported')).toHaveCount(0)
  }
  finally {
    await deleteVisualization(page.request, chart.id)
  }
})

test('the edit page of an indicator says it cannot be edited yet', async ({ page }) => {
  const indicator = await createIndicator(page.request, { title: `Edit page indicator ${Date.now()}` })
  try {
    await page.goto(`/admin/beta/visualizations/${indicator.id}`)

    const unsupported = page.getByTestId('visualization-unsupported')
    await expect(unsupported.getByText('Ce type de visualisation ne peut pas encore être modifié')).toBeVisible()
    await expect(unsupported).toContainText('Les visualisations « Indicateur » ne s’éditent pas encore ici.')
    await expect(page.getByLabel('Titre')).toHaveCount(0)
  }
  finally {
    await deleteVisualization(page.request, indicator.id)
  }
})

test('the edit page of an unknown visualization type says it cannot be edited, naming its class', async ({ page }) => {
  const chart = await createChart(page.request, { title: `Edit page unsupported ${Date.now()}` })
  try {
    await page.route(url => url.pathname === `/api/1/visualizations/${chart.id}/`, async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      await route.fulfill({ json: { ...chart, content: { class: 'Map' } } })
    })
    await page.goto(`/admin/beta/visualizations/${chart.id}`)

    const unsupported = page.getByTestId('visualization-unsupported')
    await expect(unsupported.getByText('Ce type de visualisation ne peut pas encore être modifié')).toBeVisible()
    await expect(unsupported).toContainText('Les visualisations « Map » ne s’éditent pas encore ici.')
    await expect(unsupported.getByRole('link', { name: 'Retour aux visualisations' })).toHaveAttribute('href', '/admin/site/visualizations')
    await expect(page.getByLabel('Titre')).toHaveCount(0)
  }
  finally {
    await deleteVisualization(page.request, chart.id)
  }
})
