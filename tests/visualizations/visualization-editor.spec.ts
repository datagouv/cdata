import { test, expect } from '../base'
import type { Chart } from '@datagouv/components-next'
import { API_BASE_URL, createChart, deleteVisualization, mockIndicatorData, mockTabular, RESOURCE_ID } from './fixtures'

test('a saved chart turns into an indicator, without image, and its chart draft comes back', async ({ page, request }) => {
  const chart = await createChart(request, {
    title: `Graphique devenu indicateur ${Date.now()}`,
    xColumn: 'nom_region',
    series: [{ type: 'line', column_y: 'Nombre de logements', aggregate_y: 'max', resource_id: RESOURCE_ID, column_x_name_override: null, filters: null }],
  })
  try {
    await mockTabular(page)
    const imageUploads: Array<string> = []
    page.on('request', (pageRequest) => {
      if (pageRequest.url().includes('/image/')) imageUploads.push(pageRequest.url())
    })
    await page.goto(`/admin/beta/visualizations/${chart.id}`)
    await expect(page.getByLabel('Titre')).toHaveValue(chart.title)
    const typeChooser = page.getByTestId('visualization-type')

    await mockIndicatorData(page, { 'Nombre de logements__max': 9 })
    await typeChooser.getByText('Indicateur', { exact: true }).click()
    await expect(page.getByLabel('Calcul')).toHaveValue('max')
    await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue('Nombre de logements')
    await expect(page.getByTestId('indicator-value')).toHaveText('9')

    await typeChooser.getByText('Graphique', { exact: true }).click()
    await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue('nom_region')
    await expect(page.getByRole('radio', { name: 'Courbe' })).toBeChecked()

    await typeChooser.getByText('Indicateur', { exact: true }).click()
    const responsePromise = page.waitForResponse(response =>
      response.url().includes(`/api/1/visualizations/${chart.id}/`) && response.request().method() === 'PATCH',
    )
    await page.getByRole('button', { name: 'Publier les modifications' }).click()
    const response = await responsePromise
    expect(response.status()).toBe(200)
    expect(response.request().postDataJSON()).toMatchObject({
      title: chart.title,
      content: { class: 'Indicator', resource_id: RESOURCE_ID, aggregate: 'max', column: 'Nombre de logements' },
    })
    await expect(page.getByText('Visualisation mise à jour !')).toBeVisible()
    expect(imageUploads).toEqual([])
    await expect(page.getByRole('radio', { name: 'Graphique' })).toBeEnabled()
  }
  finally {
    await deleteVisualization(request, chart.id)
  }
})

test('a chart whose columns are missing from its profile shows them and is published unchanged, but for its count series', async ({ page, request }) => {
  const chart = await createChart(request, {
    title: `Graphique à colonnes disparues ${Date.now()}`,
    xColumn: 'x_disparue',
    series: [
      { type: 'histogram', column_y: 'y_disparue', aggregate_y: 'sum', resource_id: RESOURCE_ID, column_x_name_override: null, filters: null },
      { type: 'histogram', column_y: null, aggregate_y: 'count', resource_id: RESOURCE_ID, column_x_name_override: null, filters: null } as unknown as Chart['content']['series'][number],
    ],
  })
  try {
    const before = await (await request.get(`${API_BASE_URL}/api/1/visualizations/${chart.id}/`)).json() as Chart
    await mockTabular(page)
    await page.goto(`/admin/beta/visualizations/${chart.id}`)
    await expect(page.getByTestId('source-status')).toHaveText(/^\d+ colonnes disponibles$/)
    await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue('x_disparue')
    await expect(page.getByPlaceholder('Rechercher une colonne Y...')).toHaveValue('y_disparue')

    const responsePromise = page.waitForResponse(response =>
      response.url().includes(`/api/1/visualizations/${chart.id}/`) && response.request().method() === 'PATCH',
    )
    await page.getByRole('button', { name: 'Publier les modifications' }).click()
    expect((await responsePromise).status()).toBe(200)
    const after = await (await request.get(`${API_BASE_URL}/api/1/visualizations/${chart.id}/`)).json() as Chart
    const [sumSerie, countSerie] = before.content.series
    // A count series counts the X column: the form names it in column_y.
    expect(after.content).toEqual({ ...before.content, series: [sumSerie, { ...countSerie, column_y: 'x_disparue' }] })
  }
  finally {
    await deleteVisualization(request, chart.id)
  }
})
