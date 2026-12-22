import type { Page } from '@playwright/test'
import { test, expect } from '../base'
import type { Chart } from '@datagouv/components-next'
import { assistantChatStream, createChartOutput, createChartStream, createIndicatorStream, routeAssistantStream } from '../assistantApi'
import type { AssistantChatBody } from '../assistantApi'
import { API_BASE_URL, createChart, createIndicator, deleteVisualization, lastReply, mockIndicatorData, mockTabular, RESOURCE_ID, selectResource, sendAssistantMessage, setupAndSaveChart, setupChart, waitForEditPage } from './fixtures'

// Columns of the fixture profile: a type switch drops the columns the resource lacks.
const INDICATOR_COLUMN = 'Nombre de logements'
const SECOND_SERIES_COLUMN = 'Construction'

type ChatBodyWithContext = AssistantChatBody & { visualization?: { exists?: boolean, content?: Record<string, unknown> } | null }

function twoSeriesChartStream(body: AssistantChatBody) {
  const output = createChartOutput(body.resource_id ?? RESOURCE_ID)
  const content = output.visualization.content
  output.visualization.title = 'Logements par région'
  content.x_axis = { ...content.x_axis, column_x: 'nom_region' }
  const serie = content.series[0]!
  content.series = [
    { ...serie, column_y: INDICATOR_COLUMN, aggregate_y: 'max' },
    { ...serie, column_y: SECOND_SERIES_COLUMN, aggregate_y: 'avg' },
  ]
  return createChartStream(serie.resource_id, output)
}

async function chooseXColumn(page: Page, column: string) {
  await page.getByTestId('searchable-select-choisir-quoi-afficher').click()
  await page.getByRole('option', { name: column, exact: true }).click()
  await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue(column)
}

function trackImageUploads(page: Page): Array<string> {
  const uploads: Array<string> = []
  page.on('request', (pageRequest) => {
    if (pageRequest.url().includes('/image/')) uploads.push(pageRequest.url())
  })
  return uploads
}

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

test('the assistant turns a chart draft into an indicator, and the chart comes back', async ({ page }) => {
  let turn = 0
  await routeAssistantStream(page, body => ++turn === 1 ? twoSeriesChartStream(body) : createIndicatorStream(body.resource_id ?? RESOURCE_ID))
  await setupChart(page)

  // The assistant gives the draft its second series, the X axis is then set by hand.
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements et constructions par région')
  await expect(lastReply(page)).toContainText('Graphique créé.')
  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await chooseXColumn(page, 'nom_departement')
  await expect(page.getByLabel('Calcul')).toHaveCount(2)

  await mockIndicatorData(page, { [`${INDICATOR_COLUMN}__sum`]: 1234567 })
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Combien de logements au total ?')
  await expect(lastReply(page)).toContainText('Indicateur créé.')
  await expect(lastReply(page)).toContainText('J’ai choisi un indicateur : la réponse tient en une seule valeur.')

  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await expect(page.getByRole('radio', { name: 'Indicateur' })).toBeChecked()
  await expect(page.getByLabel('Calcul')).toHaveValue('sum')
  await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue(INDICATOR_COLUMN)
  await expect(page.getByTestId('indicator-value')).toHaveText(/^1\s234\s567$/)

  await page.getByTestId('visualization-type').getByText('Graphique', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Graphique' })).toBeChecked()
  await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue('nom_departement')
  const calculations = page.getByLabel('Calcul')
  await expect(calculations).toHaveCount(2)
  await expect(calculations.nth(0)).toHaveValue('sum')
  await expect(calculations.nth(1)).toHaveValue('avg')
  const yColumns = page.getByPlaceholder('Rechercher une colonne Y...')
  await expect(yColumns.nth(0)).toHaveValue(INDICATOR_COLUMN)
  await expect(yColumns.nth(1)).toHaveValue(SECOND_SERIES_COLUMN)
})

test('a chart with a second series made by hand turns into an indicator and finds its series 2 back', async ({ page }) => {
  await setupChart(page)
  await chooseXColumn(page, 'nom_region')
  await page.getByRole('button', { name: 'Ajouter une série' }).click()
  const second = page.getByTestId('series-1')
  await second.getByLabel('Calcul').selectOption('avg')
  await second.getByTestId('searchable-select-colonne-y').click()
  await second.getByRole('option', { name: SECOND_SERIES_COLUMN, exact: true }).click()
  await expect(second.getByPlaceholder('Rechercher une colonne Y...')).toHaveValue(SECOND_SERIES_COLUMN)

  const typeChooser = page.getByTestId('visualization-type')
  await mockIndicatorData(page, { nom_region__count: 18 })
  await typeChooser.getByText('Indicateur', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Indicateur' })).toBeChecked()
  await typeChooser.getByText('Graphique', { exact: true }).click()

  await expect(page.getByLabel('Calcul')).toHaveCount(2)
  await expect(second.getByLabel('Calcul')).toHaveValue('avg')
  await expect(second.getByPlaceholder('Rechercher une colonne Y...')).toHaveValue(SECOND_SERIES_COLUMN)
})

test('a saved indicator is sent to the assistant, whose chart is not applied and a toast says why', async ({ page, request }) => {
  const indicator = await createIndicator(request, { title: `Indicateur enregistré ${Date.now()}`, aggregate: 'sum', column: INDICATOR_COLUMN })
  try {
    await mockTabular(page)
    await mockIndicatorData(page, { [`${INDICATOR_COLUMN}__sum`]: 12 })
    const chatBodies: Array<ChatBodyWithContext> = []
    await routeAssistantStream(page, (body) => {
      chatBodies.push(body)
      return twoSeriesChartStream(body)
    })
    await page.goto(`/admin/beta/visualizations/${indicator.id}`)
    await expect(page.getByTestId('indicator-value')).toHaveText('12')
    await expect(page.getByRole('radio', { name: 'Indicateur' })).toBeChecked()

    await page.getByRole('tab', { name: 'Assistant' }).click()
    await sendAssistantMessage(page, 'Montre les logements par région')
    await expect(lastReply(page)).toContainText('Graphique créé.')
    expect(chatBodies).toHaveLength(1)
    expect(chatBodies[0]!.visualization).toEqual({
      exists: true,
      title: indicator.title,
      description: indicator.description,
      content: { class: 'Indicator', resource_id: RESOURCE_ID, column: INDICATOR_COLUMN, aggregate: 'sum', filters: null, unit: null, unit_position: 'suffix' },
    })

    await expect(page.getByText('Le résultat de l’assistant n’a pas été appliqué : il propose un graphique, alors que la visualisation enregistrée est un indicateur.')).toBeVisible()

    await page.getByRole('tab', { name: 'Édition manuelle' }).click()
    await expect(page.getByRole('radio', { name: 'Indicateur' })).toBeChecked()
    await expect(page.getByLabel('Titre')).toHaveValue(indicator.title)
    await expect(page.getByTestId('indicator-value')).toHaveText('12')
  }
  finally {
    await deleteVisualization(request, indicator.id)
  }
})

test('saves an indicator created by the assistant, without image', async ({ page, request }) => {
  await routeAssistantStream(page, body => createIndicatorStream(body.resource_id ?? RESOURCE_ID))
  const imageUploads = trackImageUploads(page)
  await setupChart(page)
  await mockIndicatorData(page, { [`${INDICATOR_COLUMN}__sum`]: 1234567 })
  let createdId: string | undefined
  try {
    await page.getByRole('tab', { name: 'Assistant' }).click()
    await sendAssistantMessage(page, 'Combien de logements au total ?')
    await expect(lastReply(page)).toContainText('Indicateur créé.')
    await page.getByRole('tab', { name: 'Édition manuelle' }).click()
    await expect(page.getByTestId('indicator-value')).toHaveText(/^1\s234\s567$/)

    const responsePromise = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/1/visualizations/' && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: 'Publier la visualisation' }).click()
    const response = await responsePromise
    expect(response.status()).toBe(201)
    const { id } = await response.json() as { id: string }
    createdId = id
    expect(response.request().postDataJSON()).toMatchObject({
      title: 'Logements au total',
      description: 'Le nombre total de logements.',
      content: { class: 'Indicator', resource_id: RESOURCE_ID, aggregate: 'sum', column: INDICATOR_COLUMN, filters: null },
    })
    await expect(page.getByText('Visualisation publiée !')).toBeVisible()
    expect(imageUploads).toEqual([])
    await waitForEditPage(page, id)

    await page.reload()
    await expect(page.getByLabel('Titre')).toHaveValue('Logements au total')
    await expect(page.getByLabel('Description')).toHaveValue('Le nombre total de logements.')
    await expect(page.getByRole('radio', { name: 'Indicateur' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Graphique' })).toBeEnabled()
    await expect(page.getByLabel('Calcul')).toHaveValue('sum')
    await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue(INDICATOR_COLUMN)
    await expect(page.getByTestId('indicator-value')).toHaveText(/^1\s234\s567$/)
  }
  finally {
    if (createdId) await deleteVisualization(request, createdId)
  }
})

function routePath(page: Page) {
  return page.evaluate(() => (document.querySelector('#__nuxt') as unknown as { __vue_app__: { config: { globalProperties: { $route: { path: string } } } } }).__vue_app__.config.globalProperties.$route.path)
}

test.describe('after a creation', () => {
  test.use({ allowedConsoleMessages: ['status of 400'] })

  test('the route is the edit page, the header link opens a new creation form, whose Publier creates another one', async ({ page, request }) => {
    const chart = await setupAndSaveChart(page)
    try {
      expect(await routePath(page)).toBe(`/admin/beta/visualizations/${chart.id}`)

      await page.getByRole('button', { name: 'Publier sur data.gouv.fr' }).click()
      await page.getByRole('link', { name: 'Une visualisation' }).click()
      await expect(page).toHaveURL('/admin/beta/visualization')
      expect(await routePath(page)).toBe('/admin/beta/visualization')
      await expect(page.getByRole('heading', { name: 'Créer une visualisation' })).toBeVisible()
      await page.getByRole('tab', { name: 'Édition manuelle' }).click()
      await expect(page.getByTestId('form-panel-empty')).toBeVisible()

      // Answered here: the request is read, no second chart is created.
      const saves: Array<string> = []
      await page.route(url => url.pathname.startsWith('/api/1/visualizations/'), async (route) => {
        if (!['POST', 'PATCH'].includes(route.request().method())) return route.fallback()
        saves.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`)
        await route.fulfill({ status: 400, json: { message: 'Not saved by this test' } })
      })
      await selectResource(page)
      await page.getByLabel('Titre').fill('Seconde visualisation')
      await page.getByLabel('Description').fill('Créée après la première')
      await page.getByRole('button', { name: 'Publier la visualisation' }).click()
      await expect.poll(() => saves).toEqual(['POST /api/1/visualizations/'])
    }
    finally {
      await deleteVisualization(request, chart.id)
    }
  })
})

test('the conversation survives a type switch', async ({ page }) => {
  await routeAssistantStream(page, body => assistantChatStream(body, twoSeriesChartStream))
  await setupChart(page)
  await mockIndicatorData(page, { [`${INDICATOR_COLUMN}__max`]: 7 })
  const panel = page.getByTestId('assistant-panel')
  const typeChooser = page.getByTestId('visualization-type')

  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements et constructions par région')
  await expect(lastReply(page)).toContainText('Graphique créé.')
  await sendAssistantMessage(page, 'Ajoute l’unité « doses »')
  await expect(lastReply(page)).toContainText('Unité ajoutée.')

  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await typeChooser.getByText('Indicateur', { exact: true }).click()
  await expect(page.getByTestId('indicator-value')).toHaveText('7 doses')
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await expect(panel).toContainText('Graphique créé.')
  await expect(panel).toContainText('Unité ajoutée.')

  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await typeChooser.getByText('Graphique', { exact: true }).click()
  await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue('nom_region')
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await expect(panel).toContainText('Graphique créé.')
  await expect(panel).toContainText('Unité ajoutée.')
  await expect(panel.getByText('Logements et constructions par région')).toBeVisible()
  await expect(panel.getByText('Ajoute l’unité « doses »')).toBeVisible()
})

test('the indicator of the assistant is not applied to a saved chart, and a toast says why', async ({ page, request }) => {
  const chart = await createChart(request, {
    title: `Graphique gardé malgré l’assistant ${Date.now()}`,
    xColumn: 'nom_region',
    series: [{ type: 'line', column_y: INDICATOR_COLUMN, aggregate_y: 'max', resource_id: RESOURCE_ID, column_x_name_override: null, filters: null }],
  })
  try {
    await mockTabular(page)
    const chatBodies: Array<ChatBodyWithContext> = []
    await routeAssistantStream(page, (body) => {
      chatBodies.push(body)
      return createIndicatorStream(body.resource_id ?? RESOURCE_ID)
    })
    await page.goto(`/admin/beta/visualizations/${chart.id}`)
    await expect(page.getByLabel('Titre')).toHaveValue(chart.title)

    await page.getByRole('tab', { name: 'Assistant' }).click()
    await sendAssistantMessage(page, 'Combien de logements au total ?')
    await expect(lastReply(page)).toContainText('Indicateur créé.')
    expect(chatBodies[0]!.visualization).toMatchObject({ exists: true, title: chart.title, content: { class: 'Chart', x_axis: { column_x: 'nom_region' } } })
    await expect(page.getByText('Le résultat de l’assistant n’a pas été appliqué : il propose un indicateur, alors que la visualisation enregistrée est un graphique.')).toBeVisible()

    await page.getByRole('tab', { name: 'Édition manuelle' }).click()
    await expect(page.getByRole('radio', { name: 'Graphique' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Courbe' })).toBeChecked()
    await expect(page.getByLabel('Titre')).toHaveValue(chart.title)
    await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue('nom_region')
  }
  finally {
    await deleteVisualization(request, chart.id)
  }
})

test('locks the manual form and the source band while publishing, then unlocks them', async ({ page, request }) => {
  await setupChart(page)
  await page.getByLabel('Titre').fill(`Graphique verrouillé ${Date.now()}`)
  await page.getByLabel('Description').fill('Pendant la publication.')
  await expect(page.locator('canvas').first()).toBeVisible()
  let release: () => void = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(url => url.pathname === '/api/1/visualizations/', async (route) => {
    if (route.request().method() === 'POST') await released
    await route.fallback()
  })
  const controls = [
    page.getByRole('radio', { name: 'Indicateur' }),
    page.getByRole('radio', { name: 'Courbe' }),
    page.getByLabel('Titre'),
    page.getByPlaceholder('Rechercher une colonne à afficher...'),
    page.getByTestId('producer-select').getByRole('combobox'),
    page.getByPlaceholder('Recherchez un jeu de données...'),
    page.getByLabel('Choix de la ressource'),
  ]
  let createdId: string | undefined
  try {
    const responsePromise = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/1/visualizations/' && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: 'Publier la visualisation' }).click()
    for (const control of controls) await expect(control).toBeDisabled()

    release()
    createdId = (await (await responsePromise).json()).id
    await expect(page.getByText('Visualisation publiée !')).toBeVisible()
    for (const control of controls) await expect(control).toBeEnabled()
  }
  finally {
    release()
    if (createdId) await deleteVisualization(request, createdId)
  }
})
