import { test, expect } from '../base'
import { API_BASE, createDataset, createOrganization, createPost, deleteDatasets, deleteOrganizations, deletePosts, gotoHydrated, holdRequests, joinOrganization } from '../helpers'

test.describe('Organization pages', () => {
  test('a page without an organization URL is gone at its post address', async ({ request }) => {
    const organization = await createOrganization(request, `Deleted organization ${Date.now()}`)
    const post = await createPost(request, { organization: organization.id, name: 'Budget', kind: 'page', body_type: 'blocs' })
    try {
      await expect(await request.delete(`${API_BASE}/api/1/organizations/${organization.id}/`)).toBeOK()
      for (const prefix of ['posts', 'pages']) {
        const response = await request.get(`/${prefix}/${post.id}`, { maxRedirects: 0 })
        expect(response.status()).toBe(410)
      }
    }
    finally {
      // Deleting the organization does not delete its pages
      await deletePosts(request, [post.id])
    }
  })

  test('moderators can unpublish a reported organization page', async ({ page, request }) => {
    const organization = await createOrganization(request, `Page moderation ${Date.now()}`)
    const posts: Array<string> = []
    try {
      const post = await createPost(request, {
        organization: organization.id,
        name: `Reported page ${Date.now()}`,
        headline: 'Reported content',
        kind: 'page',
        body_type: 'blocs',
      })
      posts.push(post.id)
      const url = `${API_BASE}/api/1/posts/${post.id}/`
      await expect(await request.post(`${url}publish/`)).toBeOK()
      await expect(await request.post(`${API_BASE}/api/1/reports/`, {
        data: { subject: { class: 'Post', id: post.id }, subject_embed_id: crypto.randomUUID(), reason: 'spam', message: 'Page spam' },
      })).toBeOK()
      await gotoHydrated(page, '/admin/site/moderation?type=Post')
      const row = page.getByRole('row').filter({ hasText: post.name })
      const hide = row.getByRole('button', { name: 'Cacher l\'objet' })
      await expect(row.getByText('Publiée', { exact: true })).toBeVisible()
      await hide.click()
      await expect(hide).toBeDisabled()
      await expect(row.getByText('Brouillon', { exact: true })).toBeVisible()
      expect((await (await request.get(url)).json()).published).toBeNull()
      await row.getByTitle('Supprimer l\'objet').click()
      await expect(page.getByRole('dialog')).toContainText('Êtes-vous sûr de vouloir supprimer cet objet ?')
    }
    finally {
      await deletePosts(request, posts)
      await deleteOrganizations(request, [organization.id])
    }
  })

  test('deleting a reported page from its public address leads back to the pages of the organization', async ({ page, request }) => {
    const organization = await createOrganization(request, `Page deletion ${Date.now()}`)
    const posts: Array<string> = []
    try {
      const post = await createPost(request, {
        organization: organization.id,
        name: `Reported page ${Date.now()}`,
        headline: 'Reported content',
        kind: 'page',
        body_type: 'blocs',
      })
      posts.push(post.id)
      const url = `${API_BASE}/api/1/posts/${post.id}/`
      await expect(await request.post(`${url}publish/`)).toBeOK()
      await expect(await request.post(`${API_BASE}/api/1/reports/`, {
        data: { subject: { class: 'Post', id: post.id }, reason: 'spam', message: 'Page spam' },
      })).toBeOK()
      const published = await (await request.get(url)).json()

      await gotoHydrated(page, new URL(published.page).pathname)
      await page.getByRole('button', { name: 'Supprimer l\'objet' }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByText('Envoyer un mail automatique (voies de recours)').click()
      await dialog.getByRole('button', { name: 'Supprimer', exact: true }).click()

      await expect(page).toHaveURL(new RegExp(`/organizations/${organization.slug}/pages$`))
      await expect(page.getByText('Cette organisation n’a publié aucune page.')).toBeVisible()
      expect((await request.get(url)).status()).toBe(404)
    }
    finally {
      await deletePosts(request, posts)
      await deleteOrganizations(request, [organization.id])
    }
  })

  test('the pages admin opens under the slug of the organization', async ({ page, request }) => {
    const organization = await createOrganization(request, `Slug admin ${Date.now()}`)
    const posts: Array<string> = []
    try {
      const post = await createPost(request, { organization: organization.id, name: `Slug page ${Date.now()}`, kind: 'page', body_type: 'blocs' })
      posts.push(post.id)

      await gotoHydrated(page, `/admin/organizations/${organization.slug}/pages`)
      await expect(page.getByRole('link', { name: post.name })).toBeVisible()

      await gotoHydrated(page, `/admin/organizations/${organization.slug}/pages/${post.id}`)
      await expect(page.getByRole('heading', { level: 1, name: post.name })).toBeVisible()
    }
    finally {
      await deletePosts(request, posts)
      await deleteOrganizations(request, [organization.id])
    }
  })

  test('a partial editor keeps access to their own page when dataset assignments change', async ({ page, browser }) => {
    const organization = await createOrganization(page.request, `Page assignments ${Date.now()}`)
    const member = await browser.newContext({ storageState: 'playwright/.auth/normal-user.json' })
    const posts: Array<string> = []
    const datasets: Array<string> = []
    try {
      await joinOrganization(page.request, member.request, organization.id, 'partial_editor')
      const dataset = await createDataset(page.request, 'Local elections', 'Election results by district', { organization: organization.id })
      datasets.push(dataset.id)
      const own = await createPost(member.request, { name: 'My page', organization: organization.id, kind: 'page', body_type: 'blocs' })
      posts.push(own.id)
      const other = await createPost(page.request, { name: 'Other page', organization: organization.id, kind: 'page', body_type: 'blocs' })
      posts.push(other.id)
      const list = await member.newPage()
      await gotoHydrated(list, `/admin/organizations/${organization.id}/pages`)
      const ownRow = list.getByRole('row').filter({ hasText: own.name })
      const otherRow = list.getByRole('row').filter({ hasText: other.name })
      await expect(ownRow.getByTitle('Modifier le contenu')).toBeVisible()
      await expect(otherRow).toBeVisible()
      await expect(otherRow.getByTitle('Modifier le contenu')).toHaveCount(0)

      await gotoHydrated(page, `/admin/organizations/${organization.id}/members`)
      await page.getByRole('row').filter({ hasText: 'Normal User' }).getByTitle('Modifier').click()
      await page.getByRole('tabpanel').getByRole('row').filter({ hasText: dataset.title }).getByRole('checkbox').click()
      const recent = await createPost(member.request, { name: 'New page', organization: organization.id, kind: 'page', body_type: 'blocs' })
      posts.push(recent.id)
      await page.getByRole('button', { name: 'Valider le changement' }).click()
      await expect(page.getByRole('heading', { name: 'Modifier le membre' })).toBeHidden()
      await list.reload()
      await expect(ownRow.getByTitle('Modifier le contenu')).toBeVisible()
      await expect(list.getByRole('row').filter({ hasText: recent.name }).getByTitle('Modifier le contenu')).toBeVisible()
      const assignments = await page.request.get(`${API_BASE}/api/1/organizations/${organization.id}/assignments/`)
      expect(await assignments.json()).toContainEqual(expect.objectContaining({
        subject: expect.objectContaining({ class: 'Dataset', id: dataset.id }),
      }))

      await gotoHydrated(list, `/admin/organizations/${organization.id}/pages/${other.id}`)
      await expect(list.getByText('Vous ne pouvez pas modifier cette page.')).toBeVisible()
      await expect(list.getByRole('button', { name: 'Supprimer', exact: true })).toHaveCount(0)
    }
    finally {
      await member.close()
      await deletePosts(page.request, posts)
      await deleteDatasets(page.request, datasets)
      await deleteOrganizations(page.request, [organization.id])
    }
  })

  test('an organization without data stays out of search engines once it publishes a page', async ({ page, request }) => {
    const uniqueId = Date.now()
    const organization = await createOrganization(request, `Indexation ${uniqueId}`)
    const posts: Array<string> = []
    try {
      const post = await createPost(request, { organization: organization.id, name: `Budget ${uniqueId}`, headline: 'Le budget de la commune', kind: 'page', body_type: 'blocs' })
      posts.push(post.id)
      await expect(await request.post(`${API_BASE}/api/1/posts/${post.id}/publish/`)).toBeOK()

      for (const path of [`/pages/budget-${uniqueId}`, '/', '/pages']) {
        await page.goto(`/organizations/${organization.slug}${path}`)
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
      }
    }
    finally {
      await deletePosts(request, posts)
      await deleteOrganizations(request, [organization.id])
    }
  })

  test('a member publishes a page from the save bar', async ({ page, browser }) => {
    const uniqueId = Date.now()
    const organization = await createOrganization(page.request, `Save bar ${uniqueId}`)
    const posts: Array<string> = []
    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    try {
      const post = await createPost(page.request, {
        organization: organization.id,
        name: `Budget ${uniqueId}`,
        headline: 'Le budget de la commune',
        kind: 'page',
        body_type: 'blocs',
        blocs: [{ class: 'SectionBloc', id: crypto.randomUUID(), color: null, blocs: [{ class: 'TitleBloc', id: crypto.randomUUID(), width: null, title: `Budget ${uniqueId}`, subtitle: null }] }],
      })
      posts.push(post.id)
      const api = `${API_BASE}/api/1/posts/${post.id}/`

      await gotoHydrated(page, `/organizations/${organization.slug}/pages/budget-${uniqueId}?edit=true`)
      await page.getByRole('switch', { name: 'Visible par le public' }).click()
      await expect(page.getByText('Sera publiée')).toBeVisible()
      await page.getByRole('button', { name: 'Sauvegarder' }).click()
      await expect(page.getByText('Page sauvegardée')).toBeVisible()

      expect((await visitor.request.get(api)).status()).toBe(200)
      await expect(page.getByText('Brouillon : seuls les membres de l’organisation voient cette page.')).toHaveCount(0)
    }
    finally {
      await visitor.close()
      await deletePosts(page.request, posts)
      await deleteOrganizations(page.request, [organization.id])
    }
  })

  test('a member creates a page, writes it in place and publishes it', async ({ page, browser }) => {
    const uniqueId = Date.now()
    const organization = await createOrganization(page.request, `Pages test ${uniqueId}`)
    const title = `Élections ${uniqueId}`

    try {
      await gotoHydrated(page, `/admin/organizations/${organization.id}/pages`)
      await expect(page.getByText('Votre organisation n’a pas encore de page')).toBeVisible()
      await page.getByRole('link', { name: 'Créer une page' }).click()

      await page.getByRole('textbox', { name: 'Titre de la page' }).fill(title)
      await page.getByRole('button', { name: 'Créer la page' }).click()

      // The new page opens in the composer, its title bloc taken from the title
      await expect(page).toHaveURL(new RegExp(`/organizations/${organization.slug}/pages/elections-${uniqueId}\\?edit=true$`))
      await expect(page.getByText('Brouillon : seuls les membres de l’organisation voient cette page.')).toBeVisible()

      // Without a description, the page cannot be published: the blocs are saved in the draft
      await page.getByRole('button', { name: '+ Ajouter un sous-titre' }).click()
      await page.setViewportSize({ width: 320, height: 680 })
      await expect(page.getByRole('switch', { name: 'Visible par le public' })).toBeInViewport({ ratio: 1 })
      await page.getByRole('switch', { name: 'Visible par le public' }).click()
      await page.setViewportSize({ width: 1280, height: 720 })
      await page.getByRole('button', { name: 'Sauvegarder' }).click()
      await expect(page.getByText('Page enregistrée en brouillon : elle ne peut pas être publiée sans description.')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Sauvegarder' })).not.toBeVisible()
      await expect(page.locator('h1')).toHaveText(title)
      const draft = await (await page.request.get(`${API_BASE}/api/1/posts/${organization.id}-elections-${uniqueId}/`)).json()
      expect(draft.published).toBeNull()
      expect(draft.blocs[0].blocs[0].subtitle).toBeTruthy()

      await page.getByRole('link', { name: 'Ouvrir les paramètres' }).click()
      await page.getByRole('textbox', { name: 'Description' }).fill('Les résultats, commune par commune')
      await page.getByRole('button', { name: 'Sauvegarder' }).click()
      await expect(page.getByText('Page mise à jour')).toBeVisible()
      const publish = page.getByRole('button', { name: 'Publier', exact: true })
      await page.getByRole('textbox', { name: 'Description' }).fill('Les résultats définitifs')
      await page.getByRole('textbox', { name: 'Description' }).blur()
      await expect(publish).toBeDisabled()
      await page.getByRole('button', { name: 'Sauvegarder' }).click()
      await publish.click()
      await expect(page.getByText('Publiée', { exact: true })).toBeVisible()

      const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } })
      try {
        const visitorPage = await visitor.newPage()
        // The tab only shows once a page is published
        await visitorPage.goto(`/organizations/${organization.slug}/datasets`)
        await visitorPage.getByRole('link', { name: /^Pages/ }).click()
        await visitorPage.getByRole('link', { name: title }).click()
        await expect(visitorPage).toHaveURL(new RegExp(`/organizations/${organization.slug}/pages/elections-${uniqueId}$`))
        await expect(visitorPage.locator('h1')).toHaveText(title)
        await expect(visitorPage.getByRole('button', { name: 'Modifier', exact: true })).toHaveCount(0)

        await page.getByRole('link', { name: 'Modifier le contenu' }).click()
        await page.getByRole('switch', { name: 'Visible par le public' }).click()
        await page.getByRole('button', { name: 'Prévisualiser' }).click()
        await page.getByRole('button', { name: 'Modifier', exact: true }).click()
        await expect(page.getByRole('switch', { name: 'Visible par le public' })).not.toBeChecked()
        const path = `/api/1/posts/${draft.id}/`
        const save = await holdRequests(page, url => url.pathname === path, 'PUT')
        try {
          await page.getByRole('button', { name: 'Sauvegarder' }).click()
          await expect.poll(save.held).toBe(1)
          await expect(page.getByRole('button', { name: 'Sauvegarder', includeHidden: true })).toBeDisabled()
          expect((await visitor.request.get(`${API_BASE}${path}`)).status()).toBe(404)
        }
        finally {
          save.release()
        }
        await expect(page.getByText('Brouillon : seuls les membres de l’organisation voient cette page.')).toBeVisible()
        await page.getByRole('link', { name: 'Paramètres', exact: true }).click()
        await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
        await page.getByRole('button', { name: 'Supprimer la page', exact: true }).click()
        await expect(page.getByText('Votre organisation n’a pas encore de page')).toBeVisible()
      }
      finally {
        await visitor.close()
      }
    }
    finally {
      // Deleting the organization does not delete its pages
      const pages = await (await page.request.get(`${API_BASE}/api/1/posts/`, { params: { organization: organization.id, with_drafts: 'true' } })).json()
      await deletePosts(page.request, pages.data.map(({ id }: { id: string }) => id))
      await deleteOrganizations(page.request, [organization.id])
    }
  })
})
