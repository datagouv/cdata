import { test, expect } from '../base'
import { createDataset, createOrganization, deleteDatasets, deleteOrganizations, joinOrganization } from '../helpers'

test.describe('Partial editor without assignment', () => {
  test('sees a read-only dataset page', async ({ page, browser }) => {
    const uniqueId = Date.now()

    // The invitation and the dataset both need an organization admin, which the normal user is not.
    const adminContext = await browser.newContext({ storageState: 'playwright/.auth/user.json' })
    // An organization of its own: the normal user joins it, which other tests do in parallel
    // in theirs, and leaves it at the end.
    const organization = await createOrganization(adminContext.request, `Read-only partial editor test ${uniqueId}`)
    const dataset = await createDataset(adminContext.request, `Test read-only dataset ${uniqueId}`, 'Dataset the partial editor is not assigned to', { organization: organization.id })

    try {
      await joinOrganization(adminContext.request, page.request, organization.id, 'partial_editor')

      await page.goto(`/admin/datasets/${dataset.id}/`)

      await expect(page.getByText('Vous êtes en lecture seule.')).toBeVisible()
      await expect(page.getByText('Vous n\'avez pas la permission de modifier ce jeu de données.').first()).toBeVisible()
      await expect(page.getByLabel('Titre *', { exact: true })).toBeDisabled()
      await expect(page.getByRole('button', { name: 'Sauvegarder' })).toBeDisabled()

      // Actions reserved to editors must not be offered at all.
      await expect(page.getByRole('button', { name: 'Passer en brouillon' })).not.toBeVisible()
      await expect(page.getByRole('button', { name: 'Supprimer' })).not.toBeVisible()
    }
    finally {
      await deleteDatasets(adminContext.request, [dataset.id])
      await deleteOrganizations(adminContext.request, [organization.id])
      await adminContext.close()
    }
  })
})
