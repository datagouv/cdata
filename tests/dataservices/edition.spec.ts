import { test, expect } from '../base'
import { API_BASE, clickOutside, gotoHydrated } from '../helpers'

const createdDataservices: Array<string> = []

test.afterEach(async ({ request }) => {
  for (const id of createdDataservices.splice(0)) {
    await request.delete(`${API_BASE}/api/1/dataservices/${id}/`)
  }
})

test('can edit a dataservice and changes are visible on the public page', async ({ page, request }) => {
  const uniqueId = Date.now()
  const newTitle = `API modifiée ${uniqueId}`

  const response = await request.post(`${API_BASE}/api/1/dataservices/`, {
    data: {
      title: `Test edition dataservice ${uniqueId}`,
      description: 'API pour tester l\'édition',
    },
  })
  const dataservice = await response.json()
  createdDataservices.push(dataservice.id)

  // A fill before hydration is lost: the form would save the previous title
  await gotoHydrated(page, `/admin/dataservices/${dataservice.id}/`)

  await page.getByLabel('Nom de l\'API').fill(newTitle)
  // Blur the title input first: its "test" warning disappears on blur and the
  // layout shift would make the click miss the button (see clickOutside doc)
  await clickOutside(page)
  await page.getByRole('button', { name: 'Sauvegarder' }).click()

  // Without an OpenAPI/Swagger documentation, a confirmation modal opens first.
  // The <dialog> never gets the `open` attribute (HeadlessUI consumes it as a
  // prop), so it is not exposed with the dialog role: locate it by element.
  const confirmDialog = page.locator('dialog').filter({ hasText: 'Êtes vous-sûr de vouloir publier cette API sans documentation OpenAPI/Swagger ?' })
  await expect(confirmDialog).toBeVisible()
  await confirmDialog.getByRole('button', { name: 'Sauvegarder' }).click()

  await expect(page.getByText('Fiche API mise à jour !')).toBeVisible()

  // Coming back from another tab shows what was saved: saving again must not restore the old title
  const tabs = page.getByRole('navigation').filter({ hasText: 'Métadonnées' })
  await tabs.getByRole('link', { name: 'Jeux de données associés' }).click()
  await expect(page).toHaveURL(/\/datasets\/?$/)
  await tabs.getByRole('link', { name: 'Métadonnées' }).click()
  await expect(page.getByLabel('Nom de l\'API')).toHaveValue(newTitle)

  // The change is persisted and visible on the public page
  await page.goto(`/dataservices/${dataservice.id}/`)
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(newTitle)
})

test('restoring a dataservice keeps the actions disabled until the page shows it restored', async ({ page, request }) => {
  const response = await request.post(`${API_BASE}/api/1/dataservices/`, {
    data: {
      title: `Test restore dataservice ${Date.now()}`,
      description: 'API pour tester la restauration',
    },
  })
  const dataservice = await response.json()
  createdDataservices.push(dataservice.id)
  await request.delete(`${API_BASE}/api/1/dataservices/${dataservice.id}/`)

  await page.goto(`/admin/dataservices/${dataservice.id}/`)
  await page.waitForLoadState('networkidle')

  // Hold the reload that follows the restore
  let release: () => void = () => {}
  const released = new Promise<void>(resolve => release = resolve)
  let reloads = 0
  await page.route(url => url.pathname.replace(/\/$/, '') === `/api/1/dataservices/${dataservice.id}`, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    reloads++
    await released
    await route.fallback()
  })

  const restored = page.waitForResponse(r => r.request().method() === 'PATCH' && r.url().includes(`/api/1/dataservices/${dataservice.id}/`))
  await page.getByRole('button', { name: 'Restaurer' }).click()
  await restored
  await expect.poll(() => reloads).toBe(1)
  await expect(page.getByRole('button', { name: 'Restaurer' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Sauvegarder' })).toBeDisabled()

  release()
  await expect(page.getByText(`Restaurer l'API`)).not.toBeVisible()
})

test('the actions neither store the unsaved edits nor drop them from the form', async ({ page, request }) => {
  const title = `Test unsaved edits dataservice ${Date.now()}`
  const response = await request.post(`${API_BASE}/api/1/dataservices/`, {
    data: { title, description: 'API pour tester les actions' },
  })
  expect(response.ok()).toBe(true)
  const dataservice = await response.json()
  createdDataservices.push(dataservice.id)

  const titleInput = page.getByLabel('Nom de l\'API')
  const expectStored = async (state: { private: boolean, archived: boolean }) => {
    const stored = await (await request.get(`${API_BASE}/api/1/dataservices/${dataservice.id}/`)).json()
    expect({ private: stored.private, archived: Boolean(stored.archived_at) }).toEqual(state)
    expect(stored.deleted_at).toBeNull()
    expect(stored.title).toBe(title)
    await expect(titleInput).toHaveValue('Nom jamais sauvegardé')
  }

  await gotoHydrated(page, `/admin/dataservices/${dataservice.id}/`)
  await titleInput.fill('Nom jamais sauvegardé')
  // Blur the title input first: its "test" warning disappears on blur and the
  // layout shift would make the click miss the button (see clickOutside doc)
  await clickOutside(page)

  await page.getByRole('button', { name: 'Passer en brouillon' }).click()
  await expect(page.getByText('API passée en brouillon !')).toBeVisible()
  await expectStored({ private: true, archived: false })

  await page.getByRole('button', { name: 'Publier l\'API' }).click()
  await expect(page.getByText('API publiée !')).toBeVisible()
  await expectStored({ private: false, archived: false })

  await page.getByRole('button', { name: 'Archiver', exact: true }).click()
  await expect(page.getByText('API archivée !')).toBeVisible()
  await expectStored({ private: false, archived: true })

  await page.getByRole('button', { name: 'Désarchiver', exact: true }).click()
  await expect(page.getByText('API désarchivée !')).toBeVisible()
  await expectStored({ private: false, archived: false })

  await request.delete(`${API_BASE}/api/1/dataservices/${dataservice.id}/`)
  await gotoHydrated(page, `/admin/dataservices/${dataservice.id}/`)
  await titleInput.fill('Nom jamais sauvegardé')
  await clickOutside(page)
  await page.getByRole('button', { name: 'Restaurer' }).click()
  await expect(page.getByText('API restaurée !')).toBeVisible()
  await expectStored({ private: false, archived: false })
})
