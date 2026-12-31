import { test, expect } from '../base'
import { createDataset, deleteDatasets, gotoHydrated } from '../helpers'

const createdDatasets: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, createdDatasets)
})

test('can edit a dataset and changes are visible on the public page', async ({ page, request }) => {
  const uniqueId = Date.now()
  const newTitle = `Dataset modifié ${uniqueId}`
  const newDescription = `Description modifiée par le test E2E ${uniqueId}`

  const dataset = await createDataset(request, `Test edition dataset ${uniqueId}`, 'Dataset pour tester l\'édition')
  createdDatasets.push(dataset.id)

  // A fill before hydration is lost: the form would save the previous title
  await gotoHydrated(page, `/admin/datasets/${dataset.id}/`)

  await page.getByLabel('Titre *', { exact: true }).fill(newTitle)
  await page.getByTestId('markdown-editor').fill(newDescription)
  // The markdown editor emits its changes with a 300ms debounce: wait for the
  // model to be updated before saving
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: 'Sauvegarder' }).click()

  await expect(page.getByText('Jeu de données mis à jour !')).toBeVisible()

  // The changes are persisted and visible on the public page
  await page.goto(`/datasets/${dataset.id}/`)
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(newTitle)
  await expect(page.getByText(newDescription)).toBeVisible()
})

test('the Markdown editor keeps its list spacing and inline styles inside cells', async ({ page, request }) => {
  const dataset = await createDataset(request, `Markdown ${Date.now()}`, [
    '1. Un\n   1. Sous\n2. Deux',
    '- [ ] À faire',
    '| Code | Source |\n| --- | --- |\n| `insee` | [Lien](https://example.com) |',
  ].join('\n\n'))
  createdDatasets.push(dataset.id)

  await gotoHydrated(page, `/admin/datasets/${dataset.id}/`)
  const editor = page.getByTestId('markdown-editor')
  await expect(editor.locator('li > ol')).toHaveCSS('margin', '0px 0px 16px')
  await expect(editor.locator('li + li').filter({ hasText: 'Deux' })).toHaveCSS('margin-top', '0px')
  await expect(editor.getByText('À faire')).toHaveCSS('margin-bottom', '16px')
  const task = editor.locator('li[data-item-type="task"]')
  expect(await task.evaluate(el => getComputedStyle(el, '::marker').fontSize)).toBe('12.6px')
  await expect(editor.locator('td code')).toHaveCSS('font-size', '13px')
  await expect(editor.locator('td a')).toHaveCSS('overflow-wrap', 'break-word')
})

test('can add columns and rows from the handles of a Markdown table', async ({ page, request }) => {
  const dataset = await createDataset(request, `Tableau ${Date.now()}`, [
    '| Ville | Population | Région |',
    '| --- | ---: | --- |',
    '| Paris | 2 000 000 | Île-de-France |',
    '| Lyon | 500 000 | Auvergne-Rhône-Alpes |',
  ].join('\n'))
  createdDatasets.push(dataset.id)

  await gotoHydrated(page, `/admin/datasets/${dataset.id}/`)
  const table = page.getByTestId('markdown-editor').locator('table')
  // The white box must stop at the last cell, even when the editor is wider.
  expect(await table.evaluate(el => el.clientWidth - el.querySelector('tbody')!.offsetWidth)).toBe(0)
  await expect(table).toHaveCSS('border-collapse', 'separate')
  await table.getByText('Paris').click()
  await table.getByRole('columnheader', { name: 'Population' }).getByRole('button').click()
  await page.getByTitle('Ajouter une colonne après').click()
  await expect(table.locator('th')).toHaveCount(4)

  await table.getByText('Lyon').click()
  await table.locator('td').filter({ hasText: 'Lyon' }).getByRole('button').click()
  await page.getByTitle('Ajouter une ligne après').click()
  await expect(table.locator('tr')).toHaveCount(4)

  await page.setViewportSize({ width: 375, height: 800 })
  const scroller = table.locator('..')
  await expect(scroller).toHaveCSS('overflow-x', 'auto')
  expect(await scroller.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
  expect(await page.getByTestId('markdown-editor').evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
})

test('the link preview of the description editor keeps safe links and never renders a javascript: link', async ({ page, request }) => {
  // Any editor of the dataset can write its description through the API, so the link
  // reaches the editor of another member without going through the editor UI.
  const unsafeHref = 'javascript:alert(document.domain)'
  const safeHref = 'https://www.data.gouv.fr/'
  const dataset = await createDataset(
    request,
    `Test link preview ${Date.now()}`,
    `Introduction.\n\n[Lisez la doc](${unsafeHref})\n\n[Le site](${safeHref})`,
  )
  createdDatasets.push(dataset.id)

  await gotoHydrated(page, `/admin/datasets/${dataset.id}/`)
  const editor = page.getByTestId('markdown-editor')
  // The preview only shows up while the editor has the focus.
  await editor.focus()
  await editor.getByText('Lisez la doc').hover()

  // The tooltip still shows the stored URL, so the editor can see the link and remove it.
  const unsafePreviewLink = page.getByTitle(unsafeHref)
  await expect(unsafePreviewLink).toBeVisible()
  // Without any href, a click on the preview doesn't reload the edit page.
  await expect(unsafePreviewLink).not.toHaveAttribute('href')
  await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0)

  await editor.getByText('Le site').hover()
  await expect(page.getByTitle(safeHref)).toHaveAttribute('href', safeHref)
})
