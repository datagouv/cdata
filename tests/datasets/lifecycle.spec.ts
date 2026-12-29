import { test, expect } from '../base'
import { API_BASE, clickOutside, createDataset, deleteDatasets, gotoHydrated } from '../helpers'

const createdDatasets: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, createdDatasets)
})

// The public dataset page fires a client-side fetch to the metrics API: wait for
// networkidle before navigating away, otherwise the aborted fetch is reported as
// an uncaught error and fails the assertNoConsoleErrors fixture.
test.describe('Dataset lifecycle', () => {
  test('can switch a dataset to draft and back to public', async ({ page, request }) => {
    const dataset = await createDataset(request, `Test lifecycle private ${Date.now()}`, 'Dataset pour tester le cycle de vie')
    createdDatasets.push(dataset.id)

    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')

    // Switch to draft
    await page.getByRole('button', { name: 'Passer en brouillon' }).click()
    await expect(page.getByText('Jeu de données passé en brouillon !')).toBeVisible()

    // The public page shows the draft badge
    await page.goto(`/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()

    // Publish again
    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
    await expect(page.getByText('Jeu de données publié !')).toBeVisible()

    await page.goto(`/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('Brouillon', { exact: true })).not.toBeVisible()
  })

  test('the other actions wait while a switch to draft is running', async ({ page, request }) => {
    const dataset = await createDataset(request, `Test lifecycle pending ${Date.now()}`, 'Dataset pour tester le cycle de vie')
    createdDatasets.push(dataset.id)

    // Each action starts from the dataset as last loaded: one started before the
    // reload would act on a state the server no longer has
    let release: () => void = () => {}
    const released = new Promise<void>(resolve => release = resolve)
    let puts = 0
    await page.route(url => url.pathname === `/api/1/datasets/${dataset.id}/`, async (route) => {
      if (route.request().method() !== 'PUT') return route.fallback()
      puts++
      await released
      await route.fallback()
    })

    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')

    await page.getByRole('button', { name: 'Passer en brouillon' }).click()
    await expect.poll(() => puts).toBe(1)
    await expect(page.getByRole('button', { name: 'Sauvegarder' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Archiver', exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Supprimer', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: 'Sauvegarder' }).click({ force: true })

    release()
    await expect(page.getByText('Jeu de données passé en brouillon !')).toBeVisible()
    expect(puts).toBe(1)
    const saved = await request.get(`${API_BASE}/api/1/datasets/${dataset.id}/`)
    expect((await saved.json()).private).toBe(true)
  })

  test('saving a page loaded before a switch to draft keeps the dataset a draft', async ({ page, request }) => {
    const dataset = await createDataset(request, `Test lifecycle stale save ${Date.now()}`, 'Dataset pour tester le cycle de vie')
    createdDatasets.push(dataset.id)

    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')

    // Another tab, or another admin, switches it to draft meanwhile
    const switched = await request.put(`${API_BASE}/api/1/datasets/${dataset.id}/`, { data: { private: true } })
    expect(switched.ok()).toBe(true)

    await page.getByRole('button', { name: 'Sauvegarder' }).click()
    await expect(page.getByText('Jeu de données mis à jour !')).toBeVisible()
    const saved = await request.get(`${API_BASE}/api/1/datasets/${dataset.id}/`)
    expect((await saved.json()).private).toBe(true)
  })

  test('can archive and unarchive a dataset', async ({ page, request }) => {
    const dataset = await createDataset(request, `Test lifecycle archive ${Date.now()}`, 'Dataset pour tester le cycle de vie')
    createdDatasets.push(dataset.id)

    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')

    await page.getByRole('button', { name: 'Archiver', exact: true }).click()
    await expect(page.getByText('Jeu de données archivé !')).toBeVisible()

    // The public page shows the archived badge and is excluded from indexing
    await page.goto(`/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('Archivé', { exact: true })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

    // Unarchive
    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Désarchiver', exact: true }).click()
    await expect(page.getByText('Jeu de données désarchivé !')).toBeVisible()

    await page.goto(`/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('Archivé', { exact: true })).not.toBeVisible()
  })

  test('the actions neither store the unsaved edits nor drop them from the form', async ({ page, request }) => {
    const title = `Test lifecycle unsaved edits ${Date.now()}`
    const dataset = await createDataset(request, title, 'Dataset pour tester le cycle de vie')
    createdDatasets.push(dataset.id)
    const update = await request.put(`${API_BASE}/api/1/datasets/${dataset.id}/`, {
      data: { tags: ['e2e-archive'], temporal_coverage: { start: '2024-01-01', end: '2024-01-31' } },
    })
    expect(update.ok()).toBe(true)
    const titleInput = page.getByLabel('Titre *', { exact: true })
    const badgeSelect = page.getByTestId('badge-select')
    const pickBadge = async () => {
      await badgeSelect.click()
      await page.getByRole('option', { name: 'Données de forte valeur' }).click()
      await clickOutside(page)
    }
    const expectStored = async (state: { private: boolean, archived: boolean }) => {
      const stored = await (await request.get(`${API_BASE}/api/1/datasets/${dataset.id}/`)).json()
      expect({ private: stored.private, archived: Boolean(stored.archived) }).toEqual(state)
      expect(stored.deleted).toBeNull()
      expect(stored.title).toBe(title)
      expect(stored.tags).toEqual(['e2e-archive'])
      expect(stored.temporal_coverage).toEqual({ start: '2024-01-01', end: '2024-01-31' })
      expect(stored.badges).toEqual([])
      await expect(titleInput).toHaveValue('Titre jamais sauvegardé')
      await expect(badgeSelect.getByRole('combobox')).toHaveValue('Données de forte valeur')
    }

    await gotoHydrated(page, `/admin/datasets/${dataset.id}/`)
    await titleInput.fill('Titre jamais sauvegardé')
    // Blur the title input first: its "test" warning disappears on blur and the
    // layout shift would make the click miss the button (see clickOutside doc)
    await clickOutside(page)
    await pickBadge()

    await page.getByRole('button', { name: 'Passer en brouillon' }).click()
    await expect(page.getByText('Jeu de données passé en brouillon !')).toBeVisible()
    await expectStored({ private: true, archived: false })

    await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
    await expect(page.getByText('Jeu de données publié !')).toBeVisible()
    await expectStored({ private: false, archived: false })

    await page.getByRole('button', { name: 'Archiver', exact: true }).click()
    await expect(page.getByText('Jeu de données archivé !')).toBeVisible()
    await expectStored({ private: false, archived: true })

    await request.delete(`${API_BASE}/api/1/datasets/${dataset.id}/`)
    await gotoHydrated(page, `/admin/datasets/${dataset.id}/`)
    await titleInput.fill('Titre jamais sauvegardé')
    await clickOutside(page)
    await pickBadge()
    await page.getByRole('button', { name: 'Restaurer' }).click()
    await expect(page.getByText('Jeu de données restauré !')).toBeVisible()
    await expectStored({ private: false, archived: true })
  })

  test('can delete a dataset and restore it before the purge', async ({ page, request }) => {
    const dataset = await createDataset(request, `Test lifecycle restore ${Date.now()}`, 'Dataset pour tester le cycle de vie')
    createdDatasets.push(dataset.id)

    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')

    // Delete (as site admin, a mail option must be chosen)
    await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Êtes-vous sûr de vouloir supprimer ce jeu de données ?' })).toBeVisible()
    await dialog.getByText('Envoyer un mail automatique (voies de recours)').click()
    await dialog.getByRole('button', { name: 'Supprimer le jeu de données' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()

    // The restore banner appears, the public page shows the deleted badge
    await expect(page.getByText('Restaurer le jeu de données')).toBeVisible()
    await page.goto(`/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('Supprimé', { exact: true })).toBeVisible()

    // Restore
    await page.goto(`/admin/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Restaurer' }).click()
    await expect(page.getByText('Jeu de données restauré !')).toBeVisible()
    await expect(page.getByText('Restaurer le jeu de données')).not.toBeVisible()

    await page.goto(`/datasets/${dataset.id}/`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText('Supprimé', { exact: true })).not.toBeVisible()
  })
})
