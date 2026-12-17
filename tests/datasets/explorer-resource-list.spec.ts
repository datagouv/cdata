import { test, expect } from '../base'
import { createDatasetWithRemoteResources, deleteDatasets, openNewExplorer } from '../helpers'

const createdDatasets: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, createdDatasets)
})

test('the full-width resource list of the dataset page grows with its resources', async ({ page, request }) => {
  // Ten resources, a whole first page: much taller than the explorer's minimum height.
  const titles = Array.from({ length: 10 }, (_, index) => `Fichier numero ${String(index + 1).padStart(2, '0')}`)
  const { dataset } = await createDatasetWithRemoteResources(request, `Test explorer full list ${Date.now()}`, titles)
  createdDatasets.push(dataset.id)

  await openNewExplorer(page, `/datasets/${dataset.id}`)
  const sidebar = page.getByRole('complementary', { name: 'Ressources' })
  await sidebar.getByRole('button', { name: 'Tout afficher' }).click()
  await expect(sidebar.getByText(/^Mis à jour le /)).toHaveCount(10)

  // The list holds the search field and the resources: shown in full, it does not scroll.
  const list = sidebar.getByPlaceholder('Rechercher une ressource').locator('xpath=ancestor::label/..')
  const { scrollHeight, clientHeight } = await list.evaluate(element => ({ scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }))
  expect(scrollHeight).toBeLessThanOrEqual(clientHeight)
})
