import type { APIRequestContext, Page } from '@playwright/test'
import type { Chart, DataSeriesType, Indicator, TabularAggregateType } from '@datagouv/components-next'
import { expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { clickOutside } from '../helpers'
import { ASSISTANT_CHAT_PATH } from '../assistantApi'
import profile from './profile.json' with { type: 'json' }
import data from './data.json' with { type: 'json' }

// API calls go straight to the backend: the frontend (baseURL) does not proxy them
export const API_BASE_URL = process.env.NUXT_PUBLIC_API_BASE || 'http://dev.local:7000'
// Real resource from the test DB: bailleurs_sociaux_region.csv in "Logements sociaux et bailleurs par région"
export const RESOURCE_ID = '63f39717-e5c9-4d70-a0d5-544773c1d742'

/**
 * Mocks the tabular resource profile and data so the chart configurator can
 * render a preview without hitting the real tabular API.
 */
export async function mockTabular(page: Page) {
  await page.route('**/api/resources/*/profile/', async (route) => {
    await route.fulfill({ json: profile })
  })
  await page.route('**/api/resources/*/data/*', async (route) => {
    await route.fulfill({ json: data })
  })
}

// Playwright tries the latest route first: called after `mockTabular`, it takes over the data and leaves the profile to `mockTabular`.
export async function mockIndicatorData(page: Page, row: Record<string, unknown>, total = 1) {
  await page.route('**/api/resources/*/data/*', async (route) => {
    await route.fulfill({ json: { data: [row], links: {}, meta: { page: 1, page_size: 1, total } } })
  })
}

/** Opens a new chart, then chooses its resource with `selectResource`. */
export async function chooseResource(page: Page) {
  await page.goto('/admin/beta/visualization')
  await page.waitForLoadState('networkidle')
  await selectResource(page)
}

/**
 * Selects "Admin User" as producer, the fixture dataset and its first resource in the
 * creation form shown, waiting for the profile request whatever its answer.
 */
export async function selectResource(page: Page) {
  // Click the HeadlessUI toggle button covering the input: in the narrow source band,
  // clicking the center of the wrapper can land outside it and never open the listbox.
  await page.getByTestId('searchable-select-avec-qui-souhaitez-vous-publier').click()
  await page.getByRole('option', { name: 'Admin User', exact: true }).click()

  await page.getByTestId('searchable-select-jeu-de-donn-es').click()

  const getPromise = page.waitForResponse('**/api/1/datasets/suggest/?q=logements+sociaux*')
  await page.getByPlaceholder('Recherchez un jeu de données...').fill('logements sociaux')
  await getPromise

  await page.getByRole('option', { name: 'Logements sociaux et bailleurs par région', exact: true }).click()
  await clickOutside(page)

  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  const resourceProfilePromise = page.waitForResponse('**/api/resources/*/profile/')
  const resourceSelect = page.getByLabel('Choix de la ressource')
  await resourceSelect.selectOption({ index: 1 })

  await resourceProfilePromise
}

/**
 * Sets up the chart configurator with the shared test resource, described by
 * the recorded profile, and opens the manual tab.
 */
export async function setupChart(page: Page) {
  await mockTabular(page)
  await chooseResource(page)
  await page.waitForTimeout(300) // necessary to wait for the watch, no real async to check

  // The assistant is the default panel: most specs drive the form.
  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await expect(page.getByLabel('Titre')).toBeVisible()
  expect(await page.getByPlaceholder('Rechercher une colonne à afficher...').inputValue()).toBe('année_publication')
}

/** Waits for the edit page a creation leads to, its resource choice included: the last request it sends on its own. */
export async function waitForEditPage(page: Page, id: string) {
  await expect(page).toHaveURL(`/admin/beta/visualizations/${id}`)
  await expect(page.getByRole('heading', { name: 'Modifier la visualisation' })).toBeVisible()
  await expect(page.getByLabel('Choix de la ressource')).not.toHaveValue('')
}

export const CHART_TYPE_LABELS: Record<DataSeriesType, string> = {
  histogram: 'Histogramme',
  line: 'Courbe',
  area: 'Aire',
  pie: 'Camembert',
  donut: 'Donut',
}

export type SetupAndSaveChartOptions = {
  title?: string
  description?: string
  type?: DataSeriesType
}

/**
 * Runs the full UI flow to create a real chart: configure the resource, fill
 * title/description, wait for the preview canvas, save, and wait for the image
 * upload. Returns the created chart.
 */
export async function setupAndSaveChart(page: Page, options: SetupAndSaveChartOptions = {}): Promise<Chart> {
  await setupChart(page)

  const title = options.title ?? `Test chart ${Date.now()}`
  const description = options.description ?? 'Test chart description'

  await page.getByLabel('Titre').fill(title)
  await page.getByLabel('Description').fill(description)

  if (options.type) {
    await page.getByTestId('chart-type').getByText(CHART_TYPE_LABELS[options.type], { exact: true }).click()
  }

  // The chart preview must be rendered before saving, otherwise the capture is empty
  // and no image upload happens.
  await expect(page.locator('canvas').first()).toBeVisible()

  const saveResponsePromise = page.waitForResponse(response =>
    response.url().includes('/api/1/visualizations/') && response.request().method() === 'POST',
  )
  const imageResponsePromise = page.waitForResponse(
    response => response.url().includes('/image/') && response.request().method() === 'POST',
    { timeout: 30000 },
  )

  await page.getByRole('button', { name: 'Publier la visualisation' }).click()
  const saveResponse = await saveResponsePromise
  const chartData = (await saveResponse.json()) as Chart
  await imageResponsePromise
  await waitForEditPage(page, chartData.id)

  return chartData
}

export type CreateChartOptions = {
  title: string
  description?: string
  type?: DataSeriesType
  private?: boolean
  withImage?: boolean
  xColumn?: string
  series?: Chart['content']['series']
}

/**
 * Creates a chart directly through the API. Useful for states the UI configurator
 * cannot produce on its own (e.g. private charts or charts without a preview image).
 */
export async function createChart(request: APIRequestContext, options: CreateChartOptions): Promise<Chart> {
  const response = await request.post(`${API_BASE_URL}/api/1/visualizations/`, {
    data: {
      title: options.title,
      description: options.description ?? `Description de ${options.title}.`,
      private: options.private ?? false,
      content: {
        class: 'Chart',
        x_axis: { column_x: options.xColumn ?? 'annee', sort_x_by: null, sort_x_direction: null, type: 'discrete', limit: null },
        y_axis: { min: null, max: null, label: null, unit: null, unit_position: 'suffix' },
        series: options.series ?? [{ type: options.type ?? 'histogram', column_y: 'valeur', aggregate_y: 'sum', resource_id: RESOURCE_ID, column_x_name_override: null, filters: null }],
      },
      extras: {},
    },
  })
  if (!response.ok()) throw new Error(`Chart creation failed: ${response.status()} ${await response.text()}`)
  let chart = await response.json() as Chart

  if (options.withImage) {
    const image = readFileSync(path.join(import.meta.dirname, '../../public/nuxt_images/onboarding/logo-ign.png'))
    const imageResponse = await request.post(`${API_BASE_URL}/api/1/visualizations/${chart.id}/image/`, {
      multipart: { file: { name: 'image.png', mimeType: 'image/png', buffer: image } },
    })
    if (!imageResponse.ok()) throw new Error(`Chart image upload failed: ${imageResponse.status()} ${await imageResponse.text()}`)
    chart = await (await request.get(`${API_BASE_URL}/api/1/visualizations/${chart.id}/`)).json() as Chart
  }

  return chart
}

export type CreateIndicatorOptions = {
  title: string
  private?: boolean
  aggregate?: TabularAggregateType
  column?: string | null
  unit?: string | null
}

export async function createIndicator(request: APIRequestContext, options: CreateIndicatorOptions): Promise<Indicator> {
  const response = await request.post(`${API_BASE_URL}/api/1/visualizations/`, {
    data: {
      title: options.title,
      description: `Description de ${options.title}.`,
      private: options.private ?? false,
      content: {
        class: 'Indicator',
        resource_id: RESOURCE_ID,
        aggregate: options.aggregate ?? 'count',
        column: options.column ?? null,
        filters: null,
        unit: options.unit ?? null,
        unit_position: 'suffix',
      },
      extras: {},
    },
  })
  if (!response.ok()) throw new Error(`Indicator creation failed: ${response.status()} ${await response.text()}`)
  return await response.json() as Indicator
}

export async function deleteVisualization(request: APIRequestContext, id: string): Promise<void> {
  await request.delete(`${API_BASE_URL}/api/1/visualizations/${id}/`)
}

/** Sends `prompt` from the assistant composer and returns the chat request, checking its endpoint. */
export async function sendAssistantMessage(page: Page, prompt: string) {
  const requestPromise = page.waitForRequest(request =>
    request.url().includes(ASSISTANT_CHAT_PATH) && request.method() === 'POST',
  )
  await page.getByLabel('Votre demande').fill(prompt)
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await expect(page.getByLabel('Votre demande')).toHaveValue('')
  const request = await requestPromise
  const url = new URL(request.url())
  expect(`${url.origin}${url.pathname}`).toBe(`${API_BASE_URL.replace(/\/$/, '')}${ASSISTANT_CHAT_PATH}`)
  expect(url.searchParams.get('lang')).toBe('fr')
  return request
}

export function lastReply(page: Page) {
  return page.getByTestId('assistant-panel').locator('article').last()
}
