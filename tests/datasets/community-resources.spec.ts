import type { APIRequestContext } from '@playwright/test'
import { test, expect } from '../base'
import { API_BASE, createDataset, deleteDatasets } from '../helpers'

const createdDatasets: Array<string> = []
const createdCommunityResources: Array<string> = []

test.afterEach(async ({ request }) => {
  for (const id of createdCommunityResources.splice(0)) {
    await request.delete(`${API_BASE}/api/1/datasets/community_resources/${id}/`)
  }
  await deleteDatasets(request, createdDatasets)
})

async function createCommunityResource(request: APIRequestContext, datasetId: string, title: string): Promise<{ id: string }> {
  const response = await request.post(`${API_BASE}/api/1/datasets/community_resources/`, {
    data: {
      dataset: datasetId,
      title,
      type: 'main',
      filetype: 'remote',
      url: `https://example.com/${datasetId}/community.csv`,
      format: 'csv',
    },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create community resource "${title}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

test.describe('Dataset community resources', () => {
  test('the edit button opens the community resource in the admin page of its owner', async ({ page, request }) => {
    const uniqueId = Date.now()
    const dataset = await createDataset(request, `Test community resources ${uniqueId}`, 'Dataset de test E2E')
    createdDatasets.push(dataset.id)
    const title = `Ressource communautaire ${uniqueId}`
    const communityResource = await createCommunityResource(request, dataset.id, title)
    createdCommunityResources.push(communityResource.id)
    const me = await (await request.get(`${API_BASE}/api/1/me/`)).json()

    await page.goto(`/datasets/${dataset.slug}/community-resources`)
    await page.waitForLoadState('networkidle')
    await page.getByTestId('edit-button').click()

    await expect(page).toHaveURL(new RegExp(`/admin/users/${me.id}/community-resources\\?resource_id=${communityResource.id}$`))
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Titre *', { exact: true })).toHaveValue(title)
  })
})
