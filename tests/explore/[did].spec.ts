import { readFileSync } from 'node:fs'
import type { APIRequestContext, Page } from '@playwright/test'
import { test, expect } from '../base'
import { API_BASE, createDataset, createDatasetWithRemoteResources, createRemoteResource, deleteDatasets, openNewExplorer, gotoSettled, serverFetchedTabularProfile } from '../helpers'
import { RESOURCE_ID as TABULAR_RESOURCE_ID, mockIndicatorData, mockTabular } from '../visualizations/fixtures'

const createdDatasets: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, createdDatasets)
})

// The explorer URL of the tabular fixture resource, whose dataset is only known to the API.
async function fixtureExploreUrl(request: APIRequestContext, query = ''): Promise<string> {
  const response = await request.get(`${API_BASE}/api/2/datasets/resources/${TABULAR_RESOURCE_ID}/`)
  const { dataset_id: datasetId } = await response.json() as { dataset_id: string }
  return `/explore/${datasetId}?resource_id=${TABULAR_RESOURCE_ID}${query}`
}

function resourceTitles(count: number): Array<string> {
  return Array.from({ length: count }, (_, index) => `Fichier numero ${String(index + 1).padStart(2, '0')}`)
}

test('the mobile resource list is reachable by pointer and keyboard', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Mobile explorer ${Date.now()}`, resourceTitles(3))
  createdDatasets.push(dataset.id)
  await page.setViewportSize({ width: 375, height: 812 })
  await gotoSettled(page, `/explore/${dataset.id}?resource_id=${resources[0]!.id}`)

  const selector = page.getByRole('button', { name: /Fichier numero 01.*Choisir une autre ressource/ })
  const title = page.locator('header').getByText(resources[0]!.title, { exact: true })
  const box = (await title.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(selector).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await selector.press('Enter')
  const other = resources[2]!
  const link = page.getByRole('link', { name: other.title })
  // click() can scroll a clipped link into view even inside overflow-hidden.
  await expect.poll(() => link.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })).toBe(true)
  await page.keyboard.press('Tab')
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`resource_id=${other.id}`))
  await expect(link).toBeHidden()
})

test('the last resource is reachable in landscape on mobile', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Landscape explorer ${Date.now()}`, resourceTitles(10))
  createdDatasets.push(dataset.id)
  await page.setViewportSize({ width: 667, height: 375 })
  await gotoSettled(page, `/explore/${dataset.id}`)
  await page.getByRole('button', { name: /Choisir une autre ressource/ }).click()
  const last = page.getByRole('link', { name: resources[0]!.title })
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport({ ratio: 1 })
})

test('tablets show distinct copy actions for the resource and its WMS service', async ({ page, request }) => {
  const dataset = await createDataset(request, `Tablet explorer ${Date.now()}`, 'Dataset de test E2E')
  createdDatasets.push(dataset.id)
  const resource = await createRemoteResource(request, dataset.id, 'Limites administratives', { format: 'ogc:wms' })
  await page.setViewportSize({ width: 820, height: 1024 })
  await openNewExplorer(page, `/datasets/${dataset.slug}?resource_id=${resource.id}&tab=metadata`)
  const header = page.locator('header')
  await expect(header.getByRole('button', { name: 'Copier le lien', exact: true })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Copier le lien du service' })).toBeVisible()
})

test('the fullscreen explorer opens on the resource carried by ?resource_id', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore fullscreen ${Date.now()}`, resourceTitles(3))
  createdDatasets.push(dataset.id)
  // The API serves resources newest first, so the last created one is what the
  // explorer selects by default: target the first created one instead, otherwise
  // this passes whether ?resource_id is read or ignored.
  const target = resources[0]!
  const selectedByDefault = resources[2]!

  await page.goto(`/explore/${dataset.id}?resource_id=${target.id}`)

  await expect(page.locator('header').getByText(target.title, { exact: true })).toBeVisible({ timeout: 30000 })
  await expect(page.locator('header').getByText(selectedByDefault.title, { exact: true })).toBeHidden()
})

test('a resource beyond the first page of its group can still be deep-linked', async ({ page, request }) => {
  // The sidebar loads 10 resources per group (RESOURCE_EXPLORER_PAGE_SIZE), and the API
  // serves them newest first: the first created one lands in 12th position, out of that
  // first page, so it is only selectable through its own fetch.
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore deep link ${Date.now()}`, resourceTitles(12))
  createdDatasets.push(dataset.id)
  const outOfFirstPage = resources[0]!

  await page.goto(`/explore/${dataset.id}?resource_id=${outOfFirstPage.id}`)

  await expect(page.locator('header').getByText(outOfFirstPage.title, { exact: true })).toBeVisible({ timeout: 30000 })
})

test('clicking a resource in the sidebar updates resource_id and the viewer', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore sidebar ${Date.now()}`, resourceTitles(3))
  createdDatasets.push(dataset.id)
  const other = resources[0]!

  await page.goto(`/explore/${dataset.id}`)
  await expect(page.locator('aside')).toBeVisible({ timeout: 30000 })

  await page.locator('aside').getByRole('link', { name: other.title }).click()

  await expect(page).toHaveURL(new RegExp(`resource_id=${other.id}`))
  await expect(page.locator('header').getByText(other.title, { exact: true })).toBeVisible()
})

test('the full-width resource list replaces the viewer until a resource is picked', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore expanded list ${Date.now()}`, resourceTitles(3))
  createdDatasets.push(dataset.id)
  const other = resources[0]!
  const viewer = page.getByRole('region', { name: 'Détail de la ressource' })

  await page.goto(`/explore/${dataset.id}`)
  await expect(viewer).toBeVisible({ timeout: 30000 })

  await page.locator('aside').getByRole('button', { name: 'Tout afficher' }).click()

  await expect(viewer).toBeHidden()
  await expect(page.locator('aside').getByText(/^Mis à jour le /)).toHaveCount(3)

  await page.locator('aside').getByRole('link', { name: other.title }).click()

  await expect(page).toHaveURL(new RegExp(`resource_id=${other.id}`))
  await expect(viewer).toBeVisible()
  await expect(page.locator('header').getByText(other.title, { exact: true })).toBeVisible()
  await expect(page.locator('aside').getByRole('button', { name: 'Tout afficher' })).toBeVisible()
})

test('picking the resource already shown also closes the full-width list', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore expanded same ${Date.now()}`, resourceTitles(2))
  createdDatasets.push(dataset.id)
  const target = resources[0]!
  const viewer = page.getByRole('region', { name: 'Détail de la ressource' })

  await page.goto(`/explore/${dataset.id}?resource_id=${target.id}`)
  await expect(viewer).toBeVisible({ timeout: 30000 })

  await page.locator('aside').getByRole('button', { name: 'Tout afficher' }).click()
  await expect(viewer).toBeHidden()

  // Same URL, so no navigation to react to: the click itself closes the list.
  await page.locator('aside').getByRole('link', { name: target.title }).click()

  await expect(viewer).toBeVisible()
})

test('the full-width resource list can be left without picking a resource', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore expanded back ${Date.now()}`, resourceTitles(2))
  createdDatasets.push(dataset.id)
  const target = resources[1]!
  const viewer = page.getByRole('region', { name: 'Détail de la ressource' })

  await page.goto(`/explore/${dataset.id}?resource_id=${target.id}`)
  await expect(viewer).toBeVisible({ timeout: 30000 })
  await expect(page.locator('aside').getByTitle('Masquer le panneau')).toBeVisible()

  await page.locator('aside').getByRole('button', { name: 'Tout afficher' }).click()
  await expect(viewer).toBeHidden()
  // The panel can't be folded from the full-width list, only left.
  await expect(page.locator('aside').getByTitle('Masquer le panneau')).toBeHidden()

  await page.locator('aside').getByRole('button', { name: 'Revenir à l’explorateur' }).click()

  await expect(viewer).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`resource_id=${target.id}`))
})

test('only resources with a preview are labelled explorable in the sidebar', async ({ page, request }) => {
  const dataset = await createDataset(request, `Test explore preview mark ${Date.now()}`, 'Dataset de test E2E')
  createdDatasets.push(dataset.id)
  // An unanalysed remote CSV has no preview, a PDF always has one.
  const withoutPreview = await createRemoteResource(request, dataset.id, 'Fichier sans apercu')
  const withPreview = await createRemoteResource(request, dataset.id, 'Fichier avec apercu', { format: 'pdf' })

  await page.goto(`/explore/${dataset.id}`)
  await expect(page.locator('aside')).toBeVisible({ timeout: 30000 })
  const hoverCard = page.getByRole('tooltip')

  await page.locator('aside').getByRole('link', { name: withPreview.title }).hover()
  await expect(hoverCard.getByText(withPreview.title)).toBeVisible()
  await expect(hoverCard.getByText('Explorable')).toBeVisible()

  await page.locator('aside').getByRole('link', { name: withoutPreview.title }).hover()
  await expect(hoverCard.getByText(withoutPreview.title)).toBeVisible()
  await expect(hoverCard.getByText('Explorable')).toHaveCount(0)
})

// A one-page PDF filled with a black square, written by hand: `page.pdf()` only runs on
// Chromium. The square is a JPEG 2000 image, as in many scanned documents: pdf.js decodes
// it with a WebAssembly module loaded apart from its worker.
function blackSquarePdf(): Buffer {
  const image = readFileSync(new URL('../fixtures/black-square.j2k', import.meta.url)).toString('latin1')
  const drawing = 'q 200 0 0 200 0 0 cm /Square Do Q'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /XObject << /Square 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`,
    `<< /Type /XObject /Subtype /Image /Width 16 /Height 16 /Filter /JPXDecode /Length ${image.length} >>\nstream\n${image}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = pdf.length
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}

test('a PDF resource is drawn in the viewer, and left without errors', async ({ page, request }) => {
  const pdf = blackSquarePdf()
  const dataset = await createDataset(request, `Test explore PDF preview ${Date.now()}`, 'Dataset de test E2E')
  createdDatasets.push(dataset.id)
  const other = await createRemoteResource(request, dataset.id, 'Autre fichier')
  const pdfResource = await createRemoteResource(request, dataset.id, 'Rapport PDF', {
    format: 'pdf',
    extras: { 'analysis:content-length': pdf.length },
  })
  await page.route(pdfResource.url, route => route.fulfill({
    body: pdf,
    contentType: 'application/pdf',
    headers: { 'Access-Control-Allow-Origin': '*' },
  }))

  await page.goto(`/explore/${dataset.id}?resource_id=${pdfResource.id}`)

  const canvas = page.getByRole('region', { name: 'Détail de la ressource' }).locator('canvas')
  await expect(canvas).toHaveCount(1, { timeout: 30000 })
  // A canvas sized for the page but never drawn stays transparent: the square has to
  // leave dark pixels.
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => {
    const { data } = element.getContext('2d')!.getImageData(0, 0, element.width, element.height)
    return data.some((value, index) => index % 4 === 0 && value < 100 && data[index + 3]! > 0)
  })).toBe(true)

  // Leaving the resource unmounts the preview, which destroys its pdf.js document.
  await page.locator('aside').getByRole('link', { name: other.title }).click()
  await expect(page.locator('header').getByText(other.title, { exact: true })).toBeVisible()
  await expect(canvas).toHaveCount(0)
})

test('the full-width list labels explorable resources on the row, without a hover card', async ({ page, request }) => {
  const dataset = await createDataset(request, `Test explore expanded preview mark ${Date.now()}`, 'Dataset de test E2E')
  createdDatasets.push(dataset.id)
  const withoutPreview = await createRemoteResource(request, dataset.id, 'Fichier sans apercu')
  const withPreview = await createRemoteResource(request, dataset.id, 'Fichier avec apercu', { format: 'pdf' })

  await page.goto(`/explore/${dataset.id}`)
  await expect(page.locator('aside')).toBeVisible({ timeout: 30000 })
  await page.locator('aside').getByRole('button', { name: 'Tout afficher' }).click()

  const withPreviewRow = page.locator('aside').getByRole('link', { name: withPreview.title })
  await expect(withPreviewRow.getByText('Explorable')).toBeVisible()
  await expect(page.locator('aside').getByRole('link', { name: withoutPreview.title }).getByText('Explorable')).toHaveCount(0)

  await withPreviewRow.hover()
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})

test('the search narrows the table and survives a trip to another tab', async ({ page, request }) => {
  const exploreUrl = await fixtureExploreUrl(request)
  // The table renders client-side only, once its data request answers: wait for it
  // before typing in its search field.
  const loaded = page.waitForResponse(response => response.url().includes('/data/'), { timeout: 30000 })
  await page.goto(exploreUrl)
  await loaded
  const table = page.getByTestId('data-table')
  await expect(table.getByText('Aucun résultat trouvé.')).toBeHidden()

  const searched = page.waitForResponse(response => response.url().includes('/data/') && response.url().includes('or='), { timeout: 30000 })
  await page.getByRole('searchbox', { name: 'Rechercher une valeur' }).fill('zzqqxx-introuvable')
  expect((await searched).ok()).toBe(true)
  await expect(table.getByText('Aucun résultat trouvé.')).toBeVisible()
  await expect(page.getByText('contient "zzqqxx-introuvable"')).toBeVisible()

  await page.getByRole('tab', { name: 'Métadonnées' }).click()
  // Exact: "Structure des données" and "Métadonnées" contain it too.
  await page.getByRole('tab', { name: 'Données', exact: true }).click()

  await expect(page.getByRole('searchbox', { name: 'Rechercher une valeur' })).toHaveValue('zzqqxx-introuvable')
  await expect(page.getByTestId('data-table').getByText('Aucun résultat trouvé.')).toBeVisible()

  await page.getByRole('button', { name: 'Supprimer la recherche' }).click()

  await expect(page.getByRole('searchbox', { name: 'Rechercher une valeur' })).toHaveValue('')
  await expect(page.getByText('contient "zzqqxx-introuvable"')).toBeHidden()
  await expect(page.getByTestId('data-table').getByText('Aucun résultat trouvé.')).toBeHidden()
})

test('the filtered download holds every row matching the search', async ({ page, request }) => {
  const exploreUrl = await fixtureExploreUrl(request)
  const loaded = page.waitForResponse(response => response.url().includes('/data/'), { timeout: 30000 })
  await page.goto(exploreUrl)
  await loaded
  const table = page.getByTestId('data-table')
  const rowCount = page.getByTestId('row-count').first()
  const searchbox = page.getByRole('searchbox', { name: 'Rechercher une valeur' })
  const downloadLink = page.getByRole('link', { name: 'Télécharger les données filtrées' })
  await expect(downloadLink).toHaveCount(0)

  // No matching row: the API would answer an empty file, so there is nothing to offer.
  const searchedNothing = page.waitForResponse(response => response.url().includes('/data/') && response.url().includes('or='), { timeout: 30000 })
  await searchbox.fill('zzqqxx-introuvable')
  await searchedNothing
  await expect(table.getByText('Aucun résultat trouvé.')).toBeVisible()
  await expect(downloadLink).toHaveCount(0)
  await page.getByRole('button', { name: 'Supprimer la recherche' }).click()
  await expect(table.getByText('Aucun résultat trouvé.')).toBeHidden()

  // A value the resource holds: a French region, in a dataset broken down by region.
  const unfiltered = await rowCount.innerText()
  await searchbox.fill('OCCITANIE')
  await expect(rowCount).not.toHaveText(unfiltered, { timeout: 30000 })
  const matching = Number((await rowCount.innerText()).split('/')[0]!.replace(/\D/g, ''))
  expect(matching).toBeGreaterThan(0)

  const downloading = page.waitForEvent('download')
  await downloadLink.click()
  const file = await (await downloading).path()
  const lines = readFileSync(file, 'utf-8').trim().split('\n')

  // Every matching row, not just the page loaded on screen, under the API's header line.
  expect(lines).toHaveLength(matching + 1)
  expect(lines[0]).toMatch(/^__id,/)
})

test.describe('a search the API rejects', () => {
  // The rejection below is the point of the test: the browser logs it.
  test.use({ allowedConsoleMessages: ['the server responded with a status of 400'] })

  test('keeps the toolbar so it can be undone', async ({ page, request }) => {
    const exploreUrl = await fixtureExploreUrl(request)
    const loaded = page.waitForResponse(response => response.url().includes('/data/'), { timeout: 30000 })
    await page.goto(exploreUrl)
    await loaded
    // Only the requests that carry the search fail: the first load goes through.
    await page.route(url => url.pathname.includes('/data/') && url.searchParams.has('or'), route => route.fulfill({ status: 400, body: 'Bad request' }))
    const table = page.getByTestId('data-table')
    const rejected = 'Les données n\'ont pas pu être chargées avec cette recherche ou ces filtres.'

    const searchbox = page.getByRole('searchbox', { name: 'Rechercher une valeur' })
    await searchbox.fill('rejetee')

    await expect(table.getByText(rejected)).toBeVisible()
    await expect(page.getByText('L\'aperçu de ce fichier n\'a pas pu être chargé.')).toBeHidden()
    await expect(searchbox).toBeVisible()

    await page.getByRole('button', { name: 'Supprimer la recherche' }).click()

    await expect(searchbox).toHaveValue('')
    await expect(table.getByText(rejected)).toBeHidden()
    await expect(table.getByText('Aucun résultat trouvé.')).toBeHidden()
  })
})

test('the data structure scrolls in fullscreen down to its last column', async ({ page, request }) => {
  // A short window: the structure is taller than the space the fullscreen leaves it.
  await page.setViewportSize({ width: 1280, height: 500 })
  await page.goto(await fixtureExploreUrl(request, '&tab=data-structure'))
  const rows = page.getByRole('table', { name: 'Structure des données du fichier' }).locator('tbody tr')
  await expect(rows.first()).toBeVisible({ timeout: 30000 })

  // With the wheel, as a visitor does: a script could scroll even a clipped container.
  await rows.first().hover()
  await page.mouse.wheel(0, 5000)

  await expect(rows.last()).toBeInViewport()
})

test('a long column name leaves room to read and remove a mobile filter', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const column = 'identifiant_unique_de_la_collectivite_territoriale_responsable_du_service'
  await page.route('**/api/resources/*/profile/', route => route.fulfill({
    json: {
      profile: {
        header: [column],
        total_lines: 1,
        columns: { [column]: { format: 'string', python_type: 'string', score: 1 } },
        profile: { [column]: { nb_distinct: 1, nb_missing_values: 0, tops: [{ value: 'Paris', count: 1 }] } },
      },
    },
  }))
  await mockIndicatorData(page, { [column]: 'Paris', __id: 1 })
  await page.goto(await fixtureExploreUrl(request))
  await page.getByTestId('mobile-row').getByText('Paris').click()
  await page.getByRole('button', { name: 'Filtrer par cette valeur' }).click()
  const chip = page.getByTestId(`active-filter-${column}`)
  for (const width of [375, 820]) {
    await page.setViewportSize({ width, height: 812 })
    const value = chip.getByText(/Paris/)
    await expect(value).toBeInViewport({ ratio: 1 })
    expect(await value.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(chip.getByRole('button', { name: 'Supprimer ce filtre' })).toBeInViewport({ ratio: 1 })
  }
})

test.describe('a data structure row whose card holds no more than the row, with room enough', () => {
  // libelle: many values, none standing out, so its card only gives the count of distinct
  // values, which the row already shows when wide. sexe: its card has the frequent values.
  const profile = {
    profile: {
      header: ['libelle', 'sexe'],
      columns: {
        libelle: { format: 'string', python_type: 'string', score: 1 },
        sexe: { format: 'string', python_type: 'string', score: 1 },
      },
      total_lines: 100,
      profile: {
        libelle: { tops: [{ value: 'a', count: 1 }, { value: 'b', count: 1 }], nb_distinct: 80, nb_missing_values: 0 },
        sexe: { tops: [{ value: 'M', count: 60 }, { value: 'F', count: 40 }], nb_distinct: 2, nb_missing_values: 0 },
      },
    },
    deleted_at: null,
    dataset_id: 'dataset',
    indexes: null,
  }

  test.beforeEach(async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await mockTabular(page)
    await page.route('**/api/resources/*/profile/', route => route.fulfill({ json: profile }))
    await page.goto(await fixtureExploreUrl(request, '&tab=data-structure'))
    await expect(page.getByRole('columnheader', { name: 'Distinctes' })).toBeVisible({ timeout: 30000 })
  })

  test('does not react to the pointer', async ({ page }) => {
    const row = page.getByRole('table', { name: 'Structure des données du fichier' }).getByRole('row', { name: /libelle/ })
    await row.hover()
    await expect(row).toHaveCSS('cursor', 'auto')
    await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })

  test('a click on it leaves the open card of another column open, and no grey row behind', async ({ page }) => {
    const table = page.getByRole('table', { name: 'Structure des données du fichier' })
    await table.getByRole('row', { name: /sexe/ }).click()
    await expect(table.getByText('Valeurs les plus fréquentes')).toBeVisible()

    const row = table.getByRole('row', { name: /libelle/ })
    await row.click()
    await page.mouse.move(0, 0)
    await expect(table.getByText('Valeurs les plus fréquentes')).toBeVisible()
    await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })
})

test('leaving fullscreen lands back on the dataset page, on the same resource', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore exit ${Date.now()}`, resourceTitles(2))
  createdDatasets.push(dataset.id)
  const target = resources[1]!

  await page.goto(`/explore/${dataset.id}?resource_id=${target.id}`)
  await expect(page.locator('header').getByText(target.title, { exact: true })).toBeVisible({ timeout: 30000 })

  // The exit link uses the slug so the slug redirect doesn't drop the query.
  await page.getByRole('link', { name: 'Quitter le plein écran' }).click()

  await expect(page).toHaveURL(new RegExp(`/datasets/[^?]+\\?resource_id=${target.id}`))
})

test('the active tab is carried in the URL', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore tab ${Date.now()}`, resourceTitles(1))
  createdDatasets.push(dataset.id)
  const target = resources[0]!

  await page.goto(`/explore/${dataset.id}?resource_id=${target.id}`)
  await expect(page.getByRole('tab', { name: 'Métadonnées' })).toBeVisible({ timeout: 30000 })

  await page.getByRole('tab', { name: 'Métadonnées' }).click()
  await expect(page).toHaveURL(/tab=metadata/)

  // A link shared from that tab opens on it rather than falling back to the first one.
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Métadonnées', selected: true })).toBeVisible({ timeout: 30000 })
})

test('the viewer explore button enters fullscreen on the resource being viewed', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore entry ${Date.now()}`, resourceTitles(2))
  createdDatasets.push(dataset.id)
  const shown = resources[1]!

  await openNewExplorer(page, `/datasets/${dataset.slug}`)

  // Two links carry that name on this page — the dataset header one, which opens the
  // explorer on no resource in particular, and this one. Tell them apart by their
  // target rather than by their label.
  await page.locator('a[href*="/explore/"][href*="resource_id="]').click()

  await expect(page).toHaveURL(new RegExp(`/explore/[^?]+\\?resource_id=${shown.id}`))
  await expect(page.locator('header').getByText(shown.title, { exact: true })).toBeVisible({ timeout: 30000 })
})

test('the mobile selector is available after searching in landscape', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Rotation ${Date.now()}`, ['Paris', ...resourceTitles(10)])
  createdDatasets.push(dataset.id)
  await page.setViewportSize({ width: 844, height: 390 })
  await gotoSettled(page, `/explore/${dataset.id}`)
  await page.getByPlaceholder('Rechercher une ressource').fill('Paris')
  await page.getByRole('link', { name: 'Paris' }).click()
  const header = page.locator('header')
  await expect(header).toContainText('Paris')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: /Choisir une autre ressource/ }).click()
  await expect(page.getByRole('button', { name: /Charger plus/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(new RegExp(`resource_id=${resources[0]!.id}`))
  await expect(header).toContainText('Paris')
})

test('the mobile selector loads resources beyond the first page', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Mobile pagination ${Date.now()}`, resourceTitles(11))
  createdDatasets.push(dataset.id)
  await page.setViewportSize({ width: 375, height: 812 })
  await gotoSettled(page, `/explore/${dataset.id}`)
  await page.getByRole('button', { name: /Choisir une autre ressource/ }).click()
  await page.getByRole('button', { name: /Charger plus/ }).press('Enter')
  const last = resources[0]!
  await expect(page.getByRole('link', { name: last.title })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`resource_id=${last.id}`))
})

test('loading more resources appends the next page to its group', async ({ page, request }) => {
  // 12 resources for a page size of 10: the two oldest sit on the second page.
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore load more ${Date.now()}`, resourceTitles(12))
  createdDatasets.push(dataset.id)
  const onSecondPage = resources[0]!

  await page.goto(`/explore/${dataset.slug}`)
  await expect(page.locator('aside')).toBeVisible({ timeout: 30000 })
  await expect(page.locator('aside').getByRole('link', { name: onSecondPage.title })).toBeHidden()

  await page.locator('aside').getByRole('button', { name: 'Charger plus…' }).click()

  await expect(page.locator('aside').getByRole('link', { name: onSecondPage.title })).toBeVisible()
})

test('loading more stops when the last resource was deleted', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Deletion ${Date.now()}`, resourceTitles(11))
  createdDatasets.push(dataset.id)
  await page.setViewportSize({ width: 375, height: 812 })
  await gotoSettled(page, `/explore/${dataset.id}`)
  await page.getByRole('button', { name: /Choisir une autre ressource/ }).click()
  await expect(page.getByText('11 fichiers principaux', { exact: true }).filter({ visible: true })).toBeVisible()
  const deleted = await request.delete(`${API_BASE}/api/1/datasets/${dataset.id}/resources/${resources[0]!.id}/`)
  expect(deleted.ok()).toBe(true)
  const more = page.getByRole('button', { name: /Charger plus/ })
  await more.click()
  await expect(more).toBeHidden()
  await expect(page.getByText('10 fichiers principaux', { exact: true }).filter({ visible: true })).toBeVisible()
})

test.describe('a failed resource page', () => {
  test.use({ allowedConsoleMessages: ['the server responded with a status of 503'] })

  test('retrying loads the missing resources', async ({ page, request }) => {
    const { dataset } = await createDatasetWithRemoteResources(request, `Retry ${Date.now()}`, resourceTitles(11))
    createdDatasets.push(dataset.id)
    await gotoSettled(page, `/explore/${dataset.id}`)
    const more = page.locator('aside').getByRole('button', { name: /Charger plus/ })
    const endpoint = (url: URL) => url.pathname.endsWith('/resources/') && url.searchParams.get('page') === '2'
    await page.route(endpoint, route => route.fulfill({ status: 503, json: {} }))
    const failed = page.waitForResponse(response => endpoint(new URL(response.url())))
    await more.click()
    await failed
    await expect(more).toBeEnabled()
    await page.unroute(endpoint)
    await more.click()
    await expect(page.locator('aside').getByRole('link')).toHaveCount(11)
  })
})

test('switching resources does not pile up history entries', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore history ${Date.now()}`, resourceTitles(3))
  createdDatasets.push(dataset.id)

  await gotoSettled(page, '/explore')
  await page.goto(`/explore/${dataset.slug}`)
  await expect(page.locator('aside')).toBeVisible({ timeout: 30000 })

  await page.locator('aside').getByRole('link', { name: resources[1]!.title }).click()
  await expect(page).toHaveURL(new RegExp(`resource_id=${resources[1]!.id}`))
  await page.locator('aside').getByRole('link', { name: resources[0]!.title }).click()
  await expect(page).toHaveURL(new RegExp(`resource_id=${resources[0]!.id}`))

  // Selections replace each other, so going back leaves the explorer instead of
  // stepping through the resources we just viewed.
  await page.goBack()
  await expect(page).toHaveURL(/\/explore$/)
  await page.waitForLoadState('networkidle')
})

test('switching resources drops the filters, sort and search of the previous one', async ({ page, request }) => {
  const { dataset, resources } = await createDatasetWithRemoteResources(request, `Test explore filters reset ${Date.now()}`, resourceTitles(2))
  createdDatasets.push(dataset.id)
  const [first, second] = [resources[1]!, resources[0]!]

  const filters = encodeURIComponent(JSON.stringify({ Type: { in: ['Avis'] } }))
  await page.goto(`/explore/${dataset.id}?resource_id=${first.id}&tab=metadata&sort=-Type&filters=${filters}&q=Avis`)
  await expect(page.locator('aside')).toBeVisible({ timeout: 30000 })

  await page.locator('aside').getByRole('link', { name: second.title }).click()

  await expect(page).toHaveURL(new RegExp(`resource_id=${second.id}`))
  const query = new URL(page.url()).searchParams
  expect(query.has('sort')).toBe(false)
  expect(query.has('filters')).toBe(false)
  expect(query.has('q')).toBe(false)
  // Only the table params are dropped, not the rest of the explorer state
  expect(query.get('tab')).toBe('metadata')
})

test.describe('table state in the URL', () => {
  async function gotoFixtureResource(page: Page, request: APIRequestContext, query = '') {
    await page.goto(await fixtureExploreUrl(request, query))
  }

  test('a sort in the URL is applied to the table', async ({ page, request }) => {
    const sorted = page.waitForResponse(response => response.url().includes('/data/') && response.url().includes('Nbre_logements__sort=desc'), { timeout: 30000 })
    await gotoFixtureResource(page, request, '&sort=-Nbre_logements')
    await sorted

    await expect(page.getByRole('button', { name: 'Supprimer le tri' })).toBeVisible()
  })

  test('loads the rows once per state, with the URL\'s sort from the first request', async ({ page, request }) => {
    const rowRequests: Array<URL> = []
    page.on('request', (req) => {
      const url = new URL(req.url())
      if (url.pathname.endsWith(`/api/resources/${TABULAR_RESOURCE_ID}/data/`)) rowRequests.push(url)
    })

    await gotoFixtureResource(page, request, '&sort=-Nbre_logements')
    await expect(page.getByRole('button', { name: 'Supprimer le tri' })).toBeVisible({ timeout: 30000 })
    await page.waitForLoadState('networkidle')
    expect(rowRequests).toHaveLength(1)
    expect(rowRequests[0]!.searchParams.get('Nbre_logements__sort')).toBe('desc')

    await page.getByRole('button', { name: 'Supprimer le tri' }).click()
    await expect.poll(() => rowRequests.length).toBe(2)
    await page.waitForLoadState('networkidle')
    expect(rowRequests).toHaveLength(2)
    expect(rowRequests[1]!.searchParams.has('Nbre_logements__sort')).toBe(false)
  })

  test('dropping the sort from its chip removes it from the URL', async ({ page, request }) => {
    // The chip renders client-side only, once the data request answers.
    const loaded = page.waitForResponse(response => response.url().includes('/data/'), { timeout: 30000 })
    await gotoFixtureResource(page, request, '&sort=-Nbre_logements')
    await loaded

    await page.getByRole('button', { name: 'Supprimer le tri' }).click()

    await expect.poll(() => new URL(page.url()).searchParams.has('sort')).toBe(false)
    expect(new URL(page.url()).searchParams.get('resource_id')).toBe(TABULAR_RESOURCE_ID)
  })

  test('a search in the URL is applied to the table and shown in the search field', async ({ page, request }) => {
    const searched = page.waitForResponse(response => response.url().includes('/data/') && response.url().includes('or='), { timeout: 30000 })
    await gotoFixtureResource(page, request, '&q=zzqqxx-introuvable')
    expect((await searched).ok()).toBe(true)

    await expect(page.getByRole('searchbox', { name: 'Rechercher une valeur' })).toHaveValue('zzqqxx-introuvable')
    await expect(page.getByTestId('data-table').getByText('Aucun résultat trouvé.')).toBeVisible()
  })

  test('typing a search writes it to the URL, and removing it drops it', async ({ page, request }) => {
    const loaded = page.waitForResponse(response => response.url().includes('/data/'), { timeout: 30000 })
    await gotoFixtureResource(page, request)
    await loaded

    await page.getByRole('searchbox', { name: 'Rechercher une valeur' }).fill('OCCITANIE')
    await expect.poll(() => new URL(page.url()).searchParams.get('q'), { timeout: 30000 }).toBe('OCCITANIE')

    await page.getByRole('button', { name: 'Supprimer la recherche' }).click()
    await expect.poll(() => new URL(page.url()).searchParams.has('q')).toBe(false)
    expect(new URL(page.url()).searchParams.get('resource_id')).toBe(TABULAR_RESOURCE_ID)
  })
})

test('the explorer answers a 404 for a dataset that does not exist', async ({ page }) => {
  const response = await page.request.get('/explore/does-not-exist-at-all')

  expect(response.status()).toBe(404)
})

test('the server render leaves the Tabular API to the browser', async ({ request }) => {
  test.skip(!process.env.FAKE_SERVICES_URL, 'needs tests/fake-services.ts to see the server requests')
  const exploreUrl = await fixtureExploreUrl(request)

  const rendered = await request.get(exploreUrl)

  expect(rendered.ok()).toBe(true)
  expect(await serverFetchedTabularProfile(request, TABULAR_RESOURCE_ID)).toBe(false)
})

// The banner comes with the loaded table, client-side: these remote resources are
// unknown to the Tabular API, whose profile and rows are mocked in the browser.
test.describe('preview date banner', () => {
  async function gotoPreviewed(page: Page, request: APIRequestContext, extras: Record<string, string>) {
    const dataset = await createDataset(request, `Test preview banner ${Date.now()}`, 'Dataset de test E2E')
    createdDatasets.push(dataset.id)
    const resource = await createRemoteResource(request, dataset.id, 'previewed', {
      extras: { 'analysis:parsing:parsing_table': 'previewed', ...extras },
    })
    await page.goto(`/explore/${dataset.slug}?resource_id=${resource.id}`)
  }

  test('gives the date of the last analysis above the loaded table', async ({ page, request }) => {
    await mockTabular(page)
    // Without a detected change, a remote resource's last_modified is its creation
    // date, today: give it a change older than the analysis.
    await gotoPreviewed(page, request, {
      'analysis:parsing:finished_at': '2026-06-01T10:00:00+00:00',
      'analysis:last-modified-at': '2026-05-20T09:00:00+00:00',
    })

    await expect(page.getByTestId('data-table')).toBeVisible({ timeout: 30000 })
    await expect(page.getByText(/Aperçu mis à jour le/)).toBeVisible()
    await expect(page.getByText('Les données affichées ici peuvent différer de la dernière version.')).toHaveCount(0)
  })

  test('warns when the remote file changed after the last analysis', async ({ page, request }) => {
    await mockTabular(page)
    // A remote resource takes its last_modified from the change hydra detected.
    await gotoPreviewed(page, request, {
      'analysis:parsing:finished_at': '2026-06-01T10:00:00+00:00',
      'analysis:last-modified-at': '2026-06-08T09:00:00+00:00',
    })

    await expect(page.getByTestId('data-table')).toBeVisible({ timeout: 30000 })
    await expect(page.getByText('Les données affichées ici peuvent différer de la dernière version.')).toBeVisible()
    await expect(page.getByText(/Aperçu mis à jour le/)).toHaveCount(0)
  })

  test.describe('over a failed preview', () => {
    // The mocked 500 of the profile and its retry.
    test.use({ allowedConsoleMessages: ['the server responded with a status of 500'] })

    test('is not shown over a preview that failed to load', async ({ page, request }) => {
      await page.route('**/api/resources/*/profile/', route => route.fulfill({ status: 500, body: 'Server error' }))
      await gotoPreviewed(page, request, { 'analysis:parsing:finished_at': '2026-06-01T10:00:00+00:00' })

      await expect(page.getByText('L\'aperçu de ce fichier n\'a pas pu être chargé.')).toBeVisible({ timeout: 30000 })
      await expect(page.getByText(/Aperçu mis à jour le/)).toHaveCount(0)
    })
  })
})
