import { test, expect } from '../base'
import { API_BASE, clickOutside, createReuse, gotoHydrated } from '../helpers'

// Smallest valid PNG (1x1 pixel): the reuse form requires an image to save
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const createdReuses: Array<string> = []
const createdDataservices: Array<string> = []

test.afterEach(async ({ request }) => {
  for (const id of createdReuses.splice(0)) {
    await request.delete(`${API_BASE}/api/1/reuses/${id}/`)
  }
  for (const id of createdDataservices.splice(0)) {
    await request.delete(`${API_BASE}/api/1/dataservices/${id}/`)
  }
})

test('lists the dataservices linked to a reuse in its admin page', async ({ page, request }) => {
  const uniqueId = Date.now()
  const dataserviceTitle = `API liée ${uniqueId}`

  const dataserviceResponse = await request.post(`${API_BASE}/api/1/dataservices/`, {
    data: {
      title: dataserviceTitle,
      description: 'API liée à une réutilisation',
    },
  })
  const dataservice = await dataserviceResponse.json()
  createdDataservices.push(dataservice.id)

  const reuseResponse = await request.post(`${API_BASE}/api/1/reuses/`, {
    data: {
      title: `Test reuse dataservices ${uniqueId}`,
      description: 'Réutilisation pour tester la liste de ses API',
      url: `https://example.com/reuse-dataservices-${uniqueId}`,
      type: 'application',
      topic: 'others',
      dataservices: [dataservice.id],
    },
  })
  const reuse = await reuseResponse.json()
  createdReuses.push(reuse.id)

  // The reuse API only returns references for its dataservices: the card needs
  // the full objects (metrics, owner…) to render
  await gotoHydrated(page, `/admin/reuses/${reuse.id}/dataservices`)

  await expect(page.getByRole('link', { name: dataserviceTitle })).toBeVisible()
})

test('can edit a reuse and changes are visible on the public page', async ({ page, request }) => {
  const uniqueId = Date.now()
  const newTitle = `Réutilisation modifiée ${uniqueId}`

  const response = await request.post(`${API_BASE}/api/1/reuses/`, {
    data: {
      title: `Test edition reuse ${uniqueId}`,
      description: 'Réutilisation pour tester l\'édition',
      url: `https://example.com/edition-reuse-${uniqueId}`,
      type: 'application',
      topic: 'others',
    },
  })
  const reuse = await response.json()
  createdReuses.push(reuse.id)

  // The admin form refuses to save a reuse without an image: upload one via API
  const imageUpload = await request.post(`${API_BASE}/api/1/reuses/${reuse.id}/image`, {
    multipart: {
      file: {
        name: 'image.png',
        mimeType: 'image/png',
        buffer: PNG_1X1,
      },
    },
  })
  expect(imageUpload.ok()).toBeTruthy()

  await gotoHydrated(page, `/admin/reuses/${reuse.id}/`)

  // The image must be loaded in the form, otherwise saving is refused
  await expect(page.locator('img[src*="/images/"]')).toBeVisible()

  await page.getByLabel('Nom de la réutilisation').fill(newTitle)
  // Blur the title input first: its "test" warning disappears on blur and the
  // layout shift would make the click miss the button (see clickOutside doc)
  await clickOutside(page)
  await page.getByRole('button', { name: 'Sauvegarder' }).click()

  await expect(page.getByText('Réutilisation mise à jour !')).toBeVisible()

  // Coming back from another tab shows what was saved: saving again must not restore the old title
  const tabs = page.getByRole('navigation').filter({ hasText: 'Métadonnées' })
  await tabs.getByRole('link', { name: 'Jeux de données' }).click()
  await expect(page).toHaveURL(/\/datasets\/?$/)
  await tabs.getByRole('link', { name: 'Métadonnées' }).click()
  await expect(page.getByLabel('Nom de la réutilisation')).toHaveValue(newTitle)

  // The change is persisted and visible on the public page
  await page.goto(`/reuses/${reuse.id}/`)
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(newTitle)
})

test('the actions neither store the unsaved edits nor drop them from the form', async ({ page, request }) => {
  const uniqueId = Date.now()
  const title = `Test unsaved edits reuse ${uniqueId}`
  const reuse = await createReuse(request, title, `https://example.com/unsaved-edits-reuse-${uniqueId}`)
  createdReuses.push(reuse.id)

  const titleInput = page.getByLabel('Nom de la réutilisation')
  const expectStored = async (state: { private: boolean, archived: boolean }) => {
    const stored = await (await request.get(`${API_BASE}/api/1/reuses/${reuse.id}/`)).json()
    expect({ private: stored.private, archived: Boolean(stored.archived) }).toEqual(state)
    expect(stored.deleted).toBeNull()
    expect(stored.title).toBe(title)
    await expect(titleInput).toHaveValue('Nom jamais sauvegardé')
  }

  await gotoHydrated(page, `/admin/reuses/${reuse.id}/`)
  await titleInput.fill('Nom jamais sauvegardé')
  // Blur the title input first: its "test" warning disappears on blur and the
  // layout shift would make the click miss the button (see clickOutside doc)
  await clickOutside(page)

  await page.getByRole('button', { name: 'Passer en brouillon' }).click()
  await expect(page.getByText('Réutilisation passée en brouillon !')).toBeVisible()
  await expectStored({ private: true, archived: false })

  await page.getByRole('button', { name: 'Publier la réutilisation' }).click()
  await expect(page.getByText('Réutilisation publiée !')).toBeVisible()
  await expectStored({ private: false, archived: false })

  await page.getByRole('button', { name: 'Archiver', exact: true }).click()
  await expect(page.getByText('Réutilisation archivée !')).toBeVisible()
  await expectStored({ private: false, archived: true })

  await page.getByRole('button', { name: 'Désarchiver', exact: true }).click()
  await expect(page.getByText('Réutilisation désarchivée !')).toBeVisible()
  await expectStored({ private: false, archived: false })

  await request.delete(`${API_BASE}/api/1/reuses/${reuse.id}/`)
  await gotoHydrated(page, `/admin/reuses/${reuse.id}/`)
  await titleInput.fill('Nom jamais sauvegardé')
  await clickOutside(page)
  await page.getByRole('button', { name: 'Restaurer' }).click()
  await expect(page.getByText('Réutilisation restaurée !')).toBeVisible()
  await expectStored({ private: false, archived: false })
})
