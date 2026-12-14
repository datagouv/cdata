import { test, expect } from '../base'
import { chooseResource, createIndicator, deleteVisualization, mockIndicatorData, mockTabular, RESOURCE_ID, setupChart } from './fixtures'

test('edits an indicator and keeps its settings', async ({ page, request }) => {
  const indicator = await createIndicator(request, { title: `Indicateur édité ${Date.now()}`, aggregate: 'sum', column: 'Nombre de logements', unit: 'logements' })
  try {
    await mockTabular(page)
    await mockIndicatorData(page, { 'Nombre de logements__sum': 1234567 })
    const resourceRequests: Array<string> = []
    page.on('request', (pageRequest) => {
      if (new URL(pageRequest.url()).pathname === `/api/2/datasets/resources/${RESOURCE_ID}/`) resourceRequests.push(pageRequest.url())
    })
    await page.goto(`/admin/beta/visualizations/${indicator.id}`)

    await expect(page.getByTestId('indicator-value')).toHaveText(/^1\s234\s567\slogements$/)
    await expect(page.getByLabel('Calcul')).toHaveValue('sum')
    await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue('Nombre de logements')
    await expect(page.getByLabel('Choix de la ressource')).toHaveValue(indicator.content.resource_id)
    await expect(page.getByText('Source: Logements sociaux et bailleurs par région')).toBeVisible()
    expect(resourceRequests).toHaveLength(1)

    await page.getByLabel('Unité').fill('lgts')
    await expect(page.getByTestId('indicator-value')).toHaveText(/^1\s234\s567\slgts$/)

    const responsePromise = page.waitForResponse(response =>
      response.url().includes(`/api/1/visualizations/${indicator.id}/`) && response.request().method() === 'PATCH',
    )
    await page.getByRole('button', { name: 'Publier les modifications' }).click()
    const response = await responsePromise
    expect(response.status()).toBe(200)
    expect(response.request().postDataJSON()).toMatchObject({
      private: false,
      content: {
        class: 'Indicator',
        resource_id: indicator.content.resource_id,
        aggregate: 'sum',
        column: 'Nombre de logements',
        unit: 'lgts',
        unit_position: 'suffix',
      },
    })
    await expect(page.getByText('Visualisation mise à jour !')).toBeVisible()
  }
  finally {
    await deleteVisualization(request, indicator.id)
  }
})

test('asks for a column before publishing a sum', async ({ page, request }) => {
  const indicator = await createIndicator(request, { title: `Indicateur sans colonne ${Date.now()}`, aggregate: 'count', column: null })
  try {
    await mockTabular(page)
    await mockIndicatorData(page, { __id: 1 }, 18)
    let patched = false
    await page.route(url => url.pathname === `/api/1/visualizations/${indicator.id}/`, async (route) => {
      if (route.request().method() === 'PATCH') patched = true
      await route.fallback()
    })
    await page.goto(`/admin/beta/visualizations/${indicator.id}`)
    await expect(page.getByTestId('indicator-value')).toHaveText('18')

    await page.getByLabel('Calcul').selectOption({ label: 'Somme' })
    await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue('')
    await expect(page.getByText('Choisissez une colonne pour afficher l’indicateur.').filter({ visible: true })).toBeVisible()

    await page.getByRole('button', { name: 'Publier les modifications' }).click()
    await expect(page.getByText('Choisissez une colonne pour ce calcul.')).toBeVisible()
    const warning = page.getByTestId('chart-publish-warnings').getByRole('alert')
    await expect(warning).toContainText('À compléter : Colonne.')
    await expect(warning).not.toContainText('Titre et description obligatoires')
    await expect(page.getByPlaceholder('Rechercher une colonne...')).toBeFocused()
    expect(patched).toBe(false)
  }
  finally {
    await deleteVisualization(request, indicator.id)
  }
})

test.describe('with the columns unavailable', () => {
  test.use({ allowedConsoleMessages: ['status of 500', 'Failed to load columns'] })

  test('keeps showing and saving the column of an indicator', async ({ page, request }) => {
    const indicator = await createIndicator(request, { title: `Indicateur profil en panne ${Date.now()}`, aggregate: 'sum', column: 'Nombre de logements' })
    try {
      await mockTabular(page)
      await page.route('**/api/resources/*/profile/', route => route.fulfill({ status: 500, body: 'down' }))
      await mockIndicatorData(page, { 'Nombre de logements__sum': 12 })
      await page.goto(`/admin/beta/visualizations/${indicator.id}`)

      await expect(page.getByTestId('source-status')).toHaveText('Colonnes indisponibles')
      await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue('Nombre de logements')

      const responsePromise = page.waitForResponse(response =>
        response.url().includes(`/api/1/visualizations/${indicator.id}/`) && response.request().method() === 'PATCH',
      )
      await page.getByRole('button', { name: 'Publier les modifications' }).click()
      expect((await responsePromise).request().postDataJSON()).toMatchObject({ content: { aggregate: 'sum', column: 'Nombre de logements' } })
    }
    finally {
      await deleteVisualization(request, indicator.id)
    }
  })
})

test('creates an indicator without image and reopens it', async ({ page, request }) => {
  await mockTabular(page)
  await mockIndicatorData(page, { 'Nombre de logements__sum': 1234567.5 })
  const imageUploads: Array<string> = []
  page.on('request', (pageRequest) => {
    if (pageRequest.url().includes('/image/')) imageUploads.push(pageRequest.url())
  })
  let createdId: string | undefined
  try {
    await chooseResource(page)
    await page.getByRole('tab', { name: 'Édition manuelle' }).click()
    await page.getByTestId('visualization-type').getByText('Indicateur', { exact: true }).click()

    const title = `Indicateur créé ${Date.now()}`
    await page.getByLabel('Titre').fill(title)
    await page.getByLabel('Description').fill('Description de l’indicateur.')
    await page.getByLabel('Calcul').selectOption({ label: 'Somme' })
    await page.getByTestId('searchable-select-colonne').click()
    await page.getByRole('option', { name: 'Nombre de logements', exact: true }).click()
    await page.getByLabel('Unité').fill('logements')
    await expect(page.getByTestId('indicator-value')).toHaveText(/^1\s234\s567,5\slogements$/)

    const responsePromise = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/1/visualizations/' && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: 'Publier la visualisation' }).click()
    const response = await responsePromise
    expect(response.status()).toBe(201)
    createdId = (await response.json()).id
    expect(response.request().postDataJSON()).toMatchObject({
      title,
      private: false,
      content: {
        class: 'Indicator',
        aggregate: 'sum',
        column: 'Nombre de logements',
        unit: 'logements',
        unit_position: 'suffix',
        resource_id: RESOURCE_ID,
        filters: null,
      },
    })
    await expect(page.getByText('Visualisation publiée !')).toBeVisible()
    expect(imageUploads).toEqual([])
    await expect(page.getByRole('button', { name: 'Publier les modifications' })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Graphique' })).toBeEnabled()
    await expect(page.getByRole('heading', { name: 'Modifier la visualisation' })).toBeVisible()
    await expect(page).toHaveURL(`/admin/beta/visualizations/${createdId}`)

    await page.reload()
    await expect(page.getByRole('radio', { name: 'Indicateur' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Graphique' })).toBeEnabled()
    await expect(page.getByLabel('Calcul')).toHaveValue('sum')
    await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveValue('Nombre de logements')
    await expect(page.getByLabel('Unité')).toHaveValue('logements')

    const patchPromise = page.waitForResponse(response =>
      new URL(response.url()).pathname === `/api/1/visualizations/${createdId}/` && response.request().method() === 'PATCH',
    )
    await page.getByRole('button', { name: 'Publier les modifications' }).click()
    expect((await patchPromise).status()).toBe(200)
  }
  finally {
    if (createdId) await deleteVisualization(request, createdId)
  }
})

test('counts the rows of the filtered resource', async ({ page }) => {
  await mockTabular(page)
  const dataRequests: Array<string> = []
  await mockIndicatorData(page, { __id: 1 }, 42)
  page.on('request', (pageRequest) => {
    if (new URL(pageRequest.url()).pathname.endsWith('/data/')) dataRequests.push(pageRequest.url())
  })
  await chooseResource(page)
  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await page.getByTestId('visualization-type').getByText('Indicateur', { exact: true }).click()

  await page.getByLabel('Calcul').selectOption({ label: 'Compter les lignes' })
  await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveCount(0)
  const filters = page.locator('fieldset', { hasText: 'Filtres' })
  await page.getByRole('button', { name: 'Ajouter une règle' }).click()
  await filters.getByRole('button').first().click()
  await page.getByRole('option', { name: 'nom_region', exact: true }).click()
  await filters.getByPlaceholder('Valeur').fill('Bretagne')

  await expect(page.getByTestId('indicator-value')).toHaveText('42')
  await expect.poll(() => dataRequests.at(-1) ?? '').toContain('nom_region__exact')
  const lastRequest = decodeURIComponent(decodeURIComponent(dataRequests.at(-1) ?? ''))
  expect(lastRequest).toContain('page_size=1')
  expect(lastRequest).toContain('nom_region__exact=Bretagne')
  expect(lastRequest).not.toContain('__count')
})

test('keeps the chart flow as the default', async ({ page }) => {
  await setupChart(page)
  await expect(page.getByRole('radio', { name: 'Graphique' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Indicateur' })).not.toBeChecked()
})

test('keeps the chart source when switching type back and forth', async ({ page }) => {
  await setupChart(page)
  const typeChooser = page.getByTestId('visualization-type')
  await mockIndicatorData(page, { __id: 1 }, 7)

  await typeChooser.getByText('Indicateur', { exact: true }).click()
  await expect(page.getByLabel('Choix de la ressource')).toHaveCount(1)
  await expect(page.getByLabel('Choix de la ressource')).toHaveValue(RESOURCE_ID)
  await expect(page.getByLabel('Calcul')).toHaveValue('count')
  await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveCount(0)
  await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveCount(0)
  await expect(page.getByTestId('indicator-value')).toHaveText('7')

  // A window resize while the chart is out of the DOM must not leave its canvas empty
  await page.setViewportSize({ width: 1100, height: 800 })

  await typeChooser.getByText('Graphique', { exact: true }).click()
  await expect(page.getByLabel('Choix de la ressource')).toHaveCount(1)
  await expect(page.getByLabel('Choix de la ressource')).toHaveValue(RESOURCE_ID)
  await expect(page.getByPlaceholder('Rechercher une colonne...')).toHaveCount(0)
  await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue('année_publication')
  await expect.poll(() => page.locator('canvas').first().evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBeGreaterThan(0)
})
