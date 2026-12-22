import { test, expect } from '../base'
import type { Locator } from '@playwright/test'
import { API_BASE, createOrganization, deleteOrganizations, gotoHydrated, joinOrganization, withAccount } from '../helpers'

async function addRight(dialog: Locator, label: string) {
  await dialog.getByRole('combobox', { name: 'Ajouter un droit' }).fill(label)
  await dialog.getByRole('option', { name: label, exact: true }).click()
}

test('a sysadmin can grant and withdraw moderation without changing account roles', async ({ page }) => {
  const created = await page.request.post(`${API_BASE}/api/1/users/`, {
    data: { first_name: 'Alice', last_name: 'Martin', email: `permissions-${Date.now()}@example.com` },
  })
  expect(created.ok()).toBeTruthy()
  const { id } = await created.json()
  try {
    await gotoHydrated(page, `/admin/users/${id}/profile`)
    const edit = page.getByTitle('Gérer les droits de Alice Martin')
    await edit.click()
    const dialog = page.getByRole('dialog', { name: 'Droits de Alice Martin' })
    await addRight(dialog, 'Modérateur')
    await expect(dialog.getByText('Modérateur', { exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog).toBeHidden()
    await edit.click()
    await dialog.getByText('Droits actuels sur ce périmètre').click()
    await expect(dialog.getByText('Jeu de données · Modifier', { exact: true }).filter({ visible: true })).toBeVisible()
    await dialog.getByTitle('Retirer Modérateur').click()
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog).toBeHidden()
    const response = await page.request.get(`${API_BASE}/api/1/permissions/users/${id}/`)
    expect(await response.json()).toEqual({ grants: [] })
  }
  finally {
    await page.request.delete(`${API_BASE}/api/1/users/${id}/`)
  }
})

test('a grant on a selected organization does not require membership', async ({ page }) => {
  const org = await createOrganization(page.request, `Périmètre ${Date.now()}`)
  const created = await page.request.post(`${API_BASE}/api/1/users/`, {
    data: { first_name: 'Alice', last_name: 'Durand', email: `direct-${Date.now()}@example.com` },
  })
  expect(created.ok()).toBeTruthy()
  const { id } = await created.json()
  try {
    await gotoHydrated(page, `/admin/users/${id}/profile`)
    await page.getByTitle('Gérer les droits de Alice Durand').click()
    const dialog = page.getByRole('dialog', { name: 'Droits de Alice Durand' })
    await dialog.getByLabel('Périmètre').selectOption('organization')
    await dialog.getByRole('combobox', { name: 'Organisation', exact: true }).fill(org.name)
    await dialog.getByRole('option', { name: org.name }).click()
    await addRight(dialog, 'Jeu de données · Modifier')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog).toBeHidden()
    const response = await page.request.get(`${API_BASE}/api/1/permissions/users/${id}/effective/?scope=organization:${org.id}`)
    expect(await response.json()).toEqual({ permissions: ['dataset:update'] })
  }
  finally {
    await page.request.delete(`${API_BASE}/api/1/users/${id}/`)
    await deleteOrganizations(page.request, [org.id])
  }
})

test.describe('concurrent permission changes', () => {
  test.use({ allowedConsoleMessages: ['the server responded with a status of 409'] })

  test('a stale dialog cannot overwrite another administrator’s changes', async ({ page }) => {
    const created = await page.request.post(`${API_BASE}/api/1/users/`, {
      data: { first_name: 'Alice', last_name: 'Martin', email: `concurrent-${Date.now()}@example.com` },
    })
    expect(created.ok()).toBeTruthy()
    const { id } = await created.json()
    try {
      await gotoHydrated(page, `/admin/users/${id}/profile`)
      await page.getByTitle('Gérer les droits de Alice Martin').click()
      const dialog = page.getByRole('dialog', { name: 'Droits de Alice Martin' })
      await addRight(dialog, 'Modérateur')
      const url = `${API_BASE}/api/1/permissions/users/${id}/`
      const grants = [{ scope: 'platform', permission: 'dataset:update' }]
      expect((await page.request.put(url, { data: { grants } })).ok()).toBeTruthy()
      await dialog.getByRole('button', { name: 'Enregistrer' }).click()
      await expect(dialog).toBeHidden()
      await expect(page.getByText(/Les droits ont changé/)).toBeVisible()
      expect(await (await page.request.get(url)).json()).toEqual({ grants })
    }
    finally {
      await page.request.delete(`${API_BASE}/api/1/users/${id}/`)
    }
  })
})

test('organization permissions supplement a partial editor role', async ({ page, browser }) => {
  const org = await createOrganization(page.request, `Permissions ${Date.now()}`)
  try {
    const id = await withAccount(browser, 'playwright/.auth/normal-user.json', async (request) => {
      await joinOrganization(page.request, request, org.id, 'partial_editor')
      return (await (await request.get(`${API_BASE}/api/1/me/`)).json()).id
    })
    await gotoHydrated(page, `/admin/organizations/${org.id}/members`)
    await page.getByTitle('Gérer les droits de Normal User').click()
    const dialog = page.getByRole('dialog', { name: 'Droits de Normal User' })
    await addRight(dialog, 'Jeu de données · Modifier')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog).toBeHidden()
    const result = await page.request.get(`${API_BASE}/api/1/permissions/organizations/${org.id}/members/${id}/`)
    expect(await result.json()).toEqual({ grants: [{ scope: `organization:${org.id}`, permission: 'dataset:update' }] })
  }
  finally {
    await deleteOrganizations(page.request, [org.id])
  }
})

for (const owner of ['platform', 'organization', 'personal']) {
  test(`create, inspect and revoke a restricted ${owner} key`, async ({ page }) => {
    const org = owner === 'organization' ? await createOrganization(page.request, `Clés ${Date.now()}`) : null
    const name = `Integration ${Date.now()}`
    try {
      await gotoHydrated(page, org ? `/admin/organizations/${org.id}/profile` : owner === 'personal' ? '/admin/me/profile' : '/admin/site/api-tokens')
      await page.getByRole('button', { name: 'Créer un token' }).click()
      const dialog = page.getByRole('dialog', { name: 'Créer un token API' })
      await dialog.getByLabel('Nom (optionnel)').fill(name)
      if (owner === 'personal') {
        await dialog.getByRole('switch', { name: 'Limiter les droits du token' }).click()
        await dialog.getByLabel('Périmètre').selectOption('platform')
      }
      const create = dialog.getByRole('button', { name: 'Créer', exact: true })
      await expect(create).toBeDisabled()
      if (owner === 'platform') {
        await addRight(dialog, 'Ressource · Écrire les contrôles (check:*)')
        await addRight(dialog, 'Ressource · Écrire les analyses (analysis:*)')
      }
      else {
        await addRight(dialog, 'Jeu de données · Modifier')
      }
      await create.click()
      await expect(dialog.locator('code')).not.toBeEmpty()
      await dialog.getByRole('button', { name: 'Fermer', exact: true }).last().click()
      const token = page.getByTestId('api-token').filter({ hasText: name })
      await token.locator('summary').click()
      await expect(token.getByText(owner === 'platform' ? /Écrire les analyses/ : /Jeu de données · Modifier/)).toBeVisible()
      await token.getByTitle('Révoquer ce token').click()
      await page.getByRole('button', { name: 'Révoquer', exact: true }).click()
      await expect(token).toHaveCount(0)
    }
    finally {
      if (org) await deleteOrganizations(page.request, [org.id])
    }
  })
}
