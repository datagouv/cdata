import { test, expect } from '../base'
import { createOrganization, deleteOrganizations, gotoHydrated } from '../helpers'

test('a user who is not a sysadmin is not offered the sysadmin rights', async ({ page }) => {
  await gotoHydrated(page, '/admin/me/profile')
  await page.getByRole('button', { name: 'Créer un token' }).click()
  const dialog = page.getByRole('dialog', { name: 'Créer un token API' })

  await expect(dialog.getByLabel('Nom (optionnel)')).toBeVisible()
  await expect(dialog.getByRole('switch', { name: 'Droits sysadmin' })).toHaveCount(0)
})

test('a personal key can be limited to an organization without granting platform access', async ({ page }) => {
  const org = await createOrganization(page.request, `Clé personnelle ${Date.now()}`)
  try {
    await gotoHydrated(page, '/admin/me/profile')
    await page.getByRole('button', { name: 'Créer un token' }).click()
    const dialog = page.getByRole('dialog', { name: 'Créer un token API' })
    await dialog.getByRole('switch', { name: 'Limiter les droits du token' }).click()
    await dialog.getByRole('combobox', { name: 'Organisation', exact: true }).fill(org.name)
    await dialog.getByRole('option', { name: org.name }).click()
    await dialog.getByRole('combobox', { name: 'Ajouter un droit' }).fill('Modifier')
    await dialog.getByRole('option', { name: 'Jeu de données · Modifier', exact: true }).click()
    await expect(dialog.getByRole('button', { name: 'Créer', exact: true })).toBeEnabled()
    await dialog.getByLabel('Périmètre').selectOption('platform')
    await expect(dialog.getByText('Aucun droit disponible sur ce périmètre.')).toBeVisible()
    await expect(dialog.getByText(org.name)).toBeVisible()
  }
  finally {
    await deleteOrganizations(page.request, [org.id])
  }
})
