import { test, expect } from '../base'
import { createChart, deleteVisualization } from './fixtures'

test('the old chart admin URLs land on the visualization ones', async ({ page, request }) => {
  const chart = await createChart(page.request, { title: `Legacy urls ${Date.now()}` })
  try {
    const redirects = [
      { from: '/admin/beta/chart', to: '/admin/beta/visualization' },
      { from: `/admin/beta/charts/${chart.id}?foo=1`, to: `/admin/beta/visualizations/${chart.id}?foo=1` },
      { from: '/admin/site/charts', to: '/admin/site/visualizations' },
    ]

    for (const { from, to } of redirects) {
      const response = await request.get(from, { maxRedirects: 0 })
      expect(response.status(), from).toBe(301)
      expect(response.headers().location, from).toBe(to)

      await page.goto(from)
      await expect(page).toHaveURL(to)
    }

    await page.goto(`/admin/beta/charts/${chart.id}`)
    await expect(page.getByLabel('Titre')).toHaveValue(chart.title)
  }
  finally {
    await deleteVisualization(page.request, chart.id)
  }
})
