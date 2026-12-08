import { test, expect } from '../base'
import { createDatasetWithFakeOneInExtras, deleteDatasets } from '../helpers'

const createdDatasets: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, createdDatasets)
})

test.describe('rejected by the middleware', () => {
  // The router runs the middleware again on the initial route when the app starts in the
  // browser, and Nuxt logs the 404 it raises once more as an initialization error.
  test.use({ allowedConsoleMessages: ['NUXT_E1005'] })

  // The new reuse form loads the dataset of its `dataset_id` once mounted, which the server
  // render does not wait for: only the requests tell whether the extras were fetched.
  test('a dataset_id opening another segment does not load the extras as the dataset', async ({ page, request }) => {
    const dataset = await createDatasetWithFakeOneInExtras(request, `Test path injection ${Date.now()}`)
    createdDatasets.push(dataset.id)
    const extrasRequests: Array<string> = []
    page.on('request', (request) => {
      if (request.url().includes('/extras')) extrasRequests.push(request.url())
    })

    const response = await page.goto(`/admin/reuses/new?dataset_id=${encodeURIComponent(`${dataset.id}/extras`)}`)
    await page.waitForLoadState('networkidle')

    expect(response?.status()).toBe(404)
    expect(extrasRequests).toEqual([])
  })

  // The URL of the Sentry report: a line break cut the API path to `/api/1/reuses/`, whose
  // listing the page then rendered as a reuse.
  test('a line break in the reuse slug answers a 404 instead of loading the listing', async ({ page }) => {
    const response = await page.goto('/reuses/%0Apizza-s5:pizza=pizza')

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible()
  })
})

test('a dataset_id still loads the dataset it names', async ({ page, request }) => {
  const dataset = await createDatasetWithFakeOneInExtras(request, `Test path injection ${Date.now()}`)
  createdDatasets.push(dataset.id)
  const datasetLoaded = page.waitForResponse(response => new URL(response.url()).pathname === `/api/2/datasets/${dataset.id}/`)

  const response = await page.goto(`/admin/reuses/new?dataset_id=${dataset.id}`)

  expect(response?.status()).toBe(200)
  expect((await datasetLoaded).status()).toBe(200)
})
