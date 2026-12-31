import { test, expect } from '../base'
import { API_BASE, createDataset, createReuse, gotoHydrated } from '../helpers'

// The refused request below is the point of the tests: the browser logs it.
test.use({ allowedConsoleMessages: ['the server responded with a status of 500'] })

const createdUrls: Array<string> = []

test.afterEach(async ({ request }) => {
  for (const url of createdUrls.splice(0)) {
    await request.delete(url)
  }
})

for (const { type, featuredToast } of [
  { type: 'datasets', featuredToast: 'Jeu de données mis en avant !' },
  { type: 'reuses', featuredToast: 'Réutilisation mise en avant !' },
  { type: 'dataservices', featuredToast: 'API mise en avant !' },
]) {
  test(`the featured switch of ${type} shows the stored state, even after a refused request`, async ({ page, request }) => {
    const title = `Test featured ${type} ${Date.now()}`
    const create = {
      datasets: () => createDataset(request, title, 'Objet à mettre en avant'),
      reuses: () => createReuse(request, title, `https://example.com/featured-${Date.now()}`),
      dataservices: async () => (await request.post(`${API_BASE}/api/1/dataservices/`, { data: { title, description: 'Objet à mettre en avant' } })).json(),
    }[type]!
    const { id } = await create()
    const url = `${API_BASE}/api/1/${type}/${id}/`
    createdUrls.push(url)

    await gotoHydrated(page, `/admin/${type}/${id}/`)
    const featured = page.getByRole('switch', { name: 'Mettre en avant' })
    await expect(featured).not.toBeChecked()

    const isFeaturedUrl = (url: URL) => url.pathname === `/api/1/${type}/${id}/featured`
    await page.route(isFeaturedUrl, route => route.fulfill({ status: 500, json: {} }))
    await featured.click()
    await expect(page.getByText('Impossible de mettre en avant')).toBeVisible()
    await expect(featured).not.toBeChecked()

    await page.unroute(isFeaturedUrl)
    await featured.click()
    await expect(page.getByText(featuredToast)).toBeVisible()
    await expect(featured).toBeChecked()
    expect((await (await request.get(url)).json()).featured).toBe(true)

    // Another admin removes it meanwhile: the reload of any action shows it
    expect((await request.delete(`${url}featured/`)).ok()).toBe(true)
    await page.getByRole('button', { name: 'Archiver', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Désarchiver', exact: true })).toBeVisible()
    await expect(featured).not.toBeChecked()
  })
}
