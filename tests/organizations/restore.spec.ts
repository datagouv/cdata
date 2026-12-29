import { test, expect } from '../base'
import { API_BASE, clickOutside, createOrganization, deleteOrganizations, gotoHydrated } from '../helpers'

const createdOrganizations: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteOrganizations(request, createdOrganizations)
})

test('restoring an organization does not store the unsaved edits', async ({ page, request }) => {
  const name = `Test restore organization ${Date.now()}`
  const organization = await createOrganization(request, name)
  createdOrganizations.push(organization.id)
  const url = `${API_BASE}/api/1/organizations/${organization.id}/`
  expect((await request.delete(url)).ok()).toBe(true)

  await gotoHydrated(page, `/admin/organizations/${organization.id}/profile/`)
  await page.getByRole('textbox', { name: 'Nom *' }).fill('Nom jamais sauvegardé')
  await clickOutside(page)
  await page.getByRole('button', { name: 'Restaurer' }).click()
  await expect(page.getByText('Organisation restaurée !')).toBeVisible()

  const stored = await (await request.get(url)).json()
  expect(stored.deleted).toBeNull()
  expect(stored.name).toBe(name)
})
