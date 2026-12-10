import { test, expect } from '../base'
import { API_BASE, deleteDatasets } from '../helpers'

const datasetIds: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, datasetIds)
})

// udata keeps the datasets of a deleted account, the account itself being renamed "DELETED DELETED".
test('names a deleted owner as a deleted account, not by the name udata gives it', async ({ page, request }) => {
  const suffix = Date.now().toString(36)
  const userResponse = await request.post(`${API_BASE}/api/1/users/`, {
    data: { first_name: 'Camille', last_name: `Supprimée ${suffix}`, email: `deleted-owner-${suffix}@example.org` },
  })
  expect(userResponse.ok()).toBe(true)
  const user = await userResponse.json()

  const datasetResponse = await request.post(`${API_BASE}/api/1/datasets/`, {
    data: { title: `Jeu d'un compte supprimé ${suffix}`, description: 'Description', frequency: 'unknown', owner: user.id },
  })
  expect(datasetResponse.ok()).toBe(true)
  const dataset = await datasetResponse.json()
  datasetIds.push(dataset.id)

  expect((await request.delete(`${API_BASE}/api/1/users/${user.id}/?no_mail=true`)).status()).toBe(204)

  await page.goto(`/datasets/${dataset.id}`)
  const sidebar = page.getByRole('complementary', { name: 'Métadonnées' })
  await expect(sidebar.getByText('Compte supprimé')).toBeVisible()
  await expect(sidebar.getByText('sous la responsabilité d\'un compte aujourd\'hui supprimé')).toBeVisible()
  await expect(sidebar.getByText('DELETED')).toHaveCount(0)
})
