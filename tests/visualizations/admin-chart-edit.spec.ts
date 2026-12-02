import { test, expect } from '../base'
import { createChart, deleteVisualization } from './fixtures'

test('the edit page of another visualization type shows the unsupported state', async ({ page }) => {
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
