import type { APIRequestContext } from '@playwright/test'
import { request as playwrightRequest } from '@playwright/test'
import { test, expect } from '../base'
import { FAKE_DATASET_TITLE, createDatasetWithFakeOneInExtras, deleteDatasets, gotoHydrated } from '../helpers'

let api: APIRequestContext
const createdDatasets: Array<string> = []

test.beforeAll(async () => {
  api = await playwrightRequest.newContext({ storageState: 'playwright/.auth/user.json' })
})

test.afterAll(async () => {
  await deleteDatasets(api, createdDatasets)
  await api.dispose()
})

async function plantFakeDataset() {
  const dataset = await createDatasetWithFakeOneInExtras(api, `Test path injection ${Date.now()}`)
  createdDatasets.push(dataset.id)
  return dataset
}

test.describe('server-side render', () => {
  // The router runs the middleware again on the initial route when the app starts in the
  // browser, and Nuxt logs the 404 it raises once more as an initialization error.
  test.use({ allowedConsoleMessages: ['NUXT_E1005'] })

  test('an encoded slash in the dataset id does not load the extras as the dataset', async ({ page }) => {
    const dataset = await plantFakeDataset()

    const response = await page.goto(`/datasets/${dataset.id}%2Fextras`)

    expect(response?.status()).toBe(404)
    await expect(page.getByText(FAKE_DATASET_TITLE)).toHaveCount(0)
  })

  // The router decodes `%25` into `%`, and udata decodes the `%2F` left into a slash.
  test('a doubly encoded slash in the dataset id does not load the extras as the dataset', async ({ page }) => {
    const dataset = await plantFakeDataset()

    const response = await page.goto(`/datasets/${dataset.id}%252Fextras`)

    expect(response?.status()).toBe(404)
    await expect(page.getByText(FAKE_DATASET_TITLE)).toHaveCount(0)
  })
})

// A `next` is followed by a client-side navigation once logged in, which the server never
// renders.
test.describe('client-side navigation', () => {
  // The middleware's 404, which Nuxt logs when it aborts a client-side navigation. Not the
  // `H3Error` class name, which the build minifies.
  test.use({ allowedConsoleMessages: ['Page Not Found'] })

  test('a next leading to the extras after login shows the 404 page without loading them', async ({ page }) => {
    const dataset = await plantFakeDataset()
    const extrasRequests: Array<string> = []
    page.on('request', (request) => {
      if (request.url().includes('/extras')) extrasRequests.push(request.url())
    })

    await gotoHydrated(page, `/login?next=${encodeURIComponent(`/datasets/${dataset.id}%2Fextras`)}`)
    await page.getByLabel('Adresse email').fill('admin@example.com')
    await page.getByLabel('Mot de passe').fill('@1337Password42')
    await page.getByRole('button', { name: 'Se connecter' }).first().click()

    await expect(page.getByRole('heading', { level: 1, name: 'Page non trouvée' })).toBeVisible()
    await expect(page.getByText(FAKE_DATASET_TITLE)).toHaveCount(0)
    expect(extrasRequests).toEqual([])
  })
})
