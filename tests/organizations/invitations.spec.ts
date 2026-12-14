import { test, expect } from '@playwright/test'
import { createOrganization, deleteOrganizations } from '../helpers'

test.describe('Organization member invitations', () => {
  test('can invite member by email', async ({ page }) => {
    // The address of an existing account, which other tests make join their own
    // organizations in parallel: here it is invited into an organization of its own.
    const organization = await createOrganization(page.request, `Invitation test ${Date.now()}`)
    try {
      await page.goto(`/admin/organizations/${organization.id}/members`)

      await page.getByRole('button', { name: 'Inviter un membre' }).click()
      await expect(page.getByRole('heading', { name: 'Inviter un membre' })).toBeVisible()

      await page.locator('input[type="email"]').fill('normal@example.com')
      await page.locator('input[type="radio"][value="editor"] + label').click()

      await page.getByRole('button', { name: 'Envoyer l\'invitation' }).click()
      await expect(page.getByRole('heading', { name: 'Inviter un membre' })).not.toBeVisible({ timeout: 10000 })

      await expect(page.getByText('normal@example.com')).toBeVisible()
    }
    finally {
      await deleteOrganizations(page.request, [organization.id])
    }
  })

  test('can cancel a sent invitation', async ({ page }) => {
    const uniqueEmail = `cancel-${Date.now()}@example.com`

    await page.goto('/admin/organizations/6461fa1f4e1de2ee027048b7/members')

    await page.getByRole('button', { name: 'Inviter un membre' }).click()
    await expect(page.getByRole('heading', { name: 'Inviter un membre' })).toBeVisible()

    await page.locator('input[type="email"]').fill(uniqueEmail)
    await page.locator('input[type="radio"][value="editor"] + label').click()

    await page.getByRole('button', { name: 'Envoyer l\'invitation' }).click()
    await expect(page.getByRole('heading', { name: 'Inviter un membre' })).not.toBeVisible({ timeout: 10000 })

    await expect(page.getByText(uniqueEmail)).toBeVisible({ timeout: 10000 })

    const invitationRow = page.locator('.relative').filter({ hasText: uniqueEmail })
    await invitationRow.getByRole('button', { name: 'Annuler l\'invitation' }).click()

    await expect(page.getByText(uniqueEmail)).not.toBeVisible({ timeout: 10000 })
  })

  test('can search and select a user in invite modal', async ({ page }) => {
    await page.goto('/admin/organizations/6461fa1f4e1de2ee027048b7/members')

    await page.getByRole('button', { name: 'Inviter un membre' }).click()
    await expect(page.getByRole('heading', { name: 'Inviter un membre' })).toBeVisible()

    await page.getByTestId('searchable-select-utilisateur').click()
    await page.getByPlaceholder('Rechercher un utilisateur').fill('Admin')

    await expect(page.getByRole('option').first()).toBeVisible({ timeout: 5000 })
  })
})
