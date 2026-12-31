import type { Page } from '@playwright/test'
import { test, expect } from '../base'
import * as path from 'path'
import { API_BASE, clickOutside } from '../helpers'

const __dirname = import.meta.dirname

test('can create a minimal dataset', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Publier sur data.gouv.fr' }).click()
  await page.getByRole('link', { name: 'Un jeu de données' }).click()
  await page.getByRole('button', { name: 'Commencer la publication' }).click()
  await page.getByTestId('producer-select').click()
  await page.getByRole('option', { name: 'Admin User' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).fill('Test jeu de données')
  await page.getByRole('textbox', { name: 'Titre *' }).press('Tab')
  await page.getByTestId('markdown-editor').click()
  await page.getByTestId('markdown-editor').fill('Une description')
  await page.getByTestId('markdown-editor').press('Tab')
  await page.getByText('Il est recommandé d\'avoir une').click()
  await page.getByTestId('select-frequency').click()
  await page.getByRole('option', { name: 'Inconnu' }).click()
  await clickOutside(page)
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Ajouter des fichiers' }).click()
  // Start waiting for file chooser before clicking. Note no await.
  const fileChooserPromise = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Parcourir' }).click()
  const fileChooser = await fileChooserPromise
  await fileChooser.setFiles(path.join(__dirname, '../../public/illustrations/administration.svg'))
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
  await expect(page.locator('h1')).toContainText('Test jeu de données')
  await expect(page.locator('[id="__nuxt"]')).toContainText('Une description')
  await expect(page.locator('[id="__nuxt"]')).toContainText('Ce jeu de données a été publié à l\'initiative et sous la responsabilité de Admin User.')
  await page.getByRole('button', { name: 'Qualité des métadonnées' }).click()
  await expect(page.getByText('Description des données non renseignée')).toBeVisible()
})

test('publishing at the end of the creation keeps what was changed meanwhile', async ({ page, request }) => {
  await page.goto('/')
  const id = await createDraftDataset(page, 'Titre du formulaire')
  await expect(page.getByRole('button', { name: 'Publier le jeu de données' })).toBeVisible()

  // Another tab, or another member of the organization, edits the draft meanwhile
  const edited = await request.put(`${API_BASE}/api/1/datasets/${id}/`, { data: { title: 'Titre corrigé ailleurs' } })
  expect(edited.ok()).toBe(true)

  await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
  await expect(page.locator('h1')).toContainText('Titre corrigé ailleurs')
  const published = await (await request.get(`${API_BASE}/api/1/datasets/${id}/`)).json()
  expect(published.private).toBe(false)
  expect(published.resources).toHaveLength(1)
})

test('the frequency select lists the common frequencies before the others', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Publier sur data.gouv.fr' }).click()
  await page.getByRole('link', { name: 'Un jeu de données' }).click()
  await page.getByRole('button', { name: 'Commencer la publication' }).click()
  await page.getByTestId('select-frequency').click()

  const rows = page.getByRole('listbox').locator('li')
  await expect(rows.first()).toBeVisible()
  const labels = (await rows.allTextContents()).map(label => label.trim())

  expect(labels.slice(0, 10)).toEqual([
    'Fréquences courantes',
    'Temps réel',
    'Quotidienne',
    'Hebdomadaire',
    'Mensuelle',
    'Trimestrielle',
    'Annuelle',
    'Ponctuelle',
    'Sans régularité',
    'Autres fréquences',
  ])
  // The whole vocabulary is still reachable, under the second group.
  expect(labels).toContain('Inconnu')
})

async function createMinimalDataset(page: Page, title: string) {
  await createDraftDataset(page, title)
  await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
}

// Up to the last step, which offers to publish the draft. Returns its id.
async function createDraftDataset(page: Page, title: string): Promise<string> {
  await page.getByRole('button', { name: 'Publier sur data.gouv.fr' }).click()
  await page.getByRole('link', { name: 'Un jeu de données' }).click()
  await page.getByRole('button', { name: 'Commencer la publication' }).click()
  await page.getByTestId('producer-select').click()
  await page.getByRole('option', { name: 'Admin User' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).fill(title)
  await page.getByRole('textbox', { name: 'Titre *' }).press('Tab')
  await page.getByTestId('markdown-editor').click()
  await page.getByTestId('markdown-editor').fill('Une description')
  await page.getByTestId('markdown-editor').press('Tab')
  await page.getByText('Il est recommandé d\'avoir une').click()
  await page.getByTestId('select-frequency').click()
  await page.getByRole('option', { name: 'Inconnu' }).click()
  await clickOutside(page)
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Ajouter des fichiers' }).click()
  // Start waiting for file chooser before clicking. Note no await.
  const fileChooserPromise = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Parcourir' }).click()
  const fileChooser = await fileChooserPromise
  await fileChooser.setFiles(path.join(__dirname, '../../public/illustrations/administration.svg'))
  await page.getByRole('button', { name: 'Envoyer' }).click()
  const created = page.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/1/datasets/')
  await page.getByRole('button', { name: 'Suivant' }).click()
  return (await (await created).json()).id
}

test('creating a second dataset in the same session does not reuse the first one', async ({ page }) => {
  // First dataset, full flow until the published page.
  await page.goto('/')
  await createMinimalDataset(page, 'Premier JDD')
  await expect(page.locator('h1')).toContainText('Premier JDD')

  // Second dataset, started via client-side navigation (no page reload) so the
  // wizard state from the first flow is still live. This is what reproduces the
  // bug: the old dataset must not be reused for the second publication.
  await createMinimalDataset(page, 'Second JDD')

  // With the bug, `newDataset` still held the first dataset, so the file was
  // attached to it and we navigated back to "Premier JDD".
  await expect(page.locator('h1')).toContainText('Second JDD')
})

test('can create a dataset with full information', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Publier sur data.gouv.fr' }).click()
  await page.getByRole('link', { name: 'Un jeu de données' }).click()
  await page.getByRole('button', { name: 'Commencer la publication' }).click()
  await page.getByTestId('searchable-select-v-rifiez-l-identit-avec-laquelle-vous-souhaitez-publier').click()
  await page.getByRole('option', { name: 'Admin User' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).fill('Mon super jeu de données')
  await page.getByRole('textbox', { name: 'Acronyme' }).click()
  await page.getByRole('textbox', { name: 'Acronyme' }).fill('MSJD')
  await page.getByTestId('markdown-editor').fill(`Contrary to popular belief, Lorem Ipsum is not simply random text. It has roots in a piece of classical Latin literature from 45 BC, making it over 2000 years old. Richard McClintock, a Latin professor at Hampden-Sydney College in Virginia, looked up one of the more obscure Latin words, consectetur, from a Lorem Ipsum passage, and going through the cites of the word in classical literature, discovered the undoubtable source. Lorem Ipsum comes from sections 1.10.32 and 1.10.33 of "de Finibus Bonorum et Malorum" (The Extremes of Good and Evil) by Cicero, written in 45 BC. This book is a treatise on the theory of ethics, very popular during the Renaissance. The first line of Lorem Ipsum, "Lorem ipsum dolor sit amet..", comes from a line in section 1.10.32.

The standard chunk of Lorem Ipsum used since the 1500s is reproduced below for those interested. Sections 1.10.32 and 1.10.33 from "de Finibus Bonorum et Malorum" by Cicero are also reproduced in their exact original form, accompanied by English versions from the 1914 translation by H. Rackham.`)
  await page.getByTestId('searchable-select-mots-cl-s').click()
  await page.getByPlaceholder('Chercher un mot clé…').fill('test')
  await page.getByRole('option', { name: 'test' }).click()
  await page.getByPlaceholder('Chercher un mot clé…').fill('toto')
  await page.getByRole('option', { name: 'toto' }).click()
  await clickOutside(page)
  const selectedTags = page.getByTestId('selected-tags')
  await expect(selectedTags.getByRole('button')).toHaveCount(2)
  // Each tag button reads "Supprimer <keyword>": the verb is visually hidden text
  await expect(selectedTags.getByRole('button')).toHaveText(['Supprimer test', 'Supprimer toto'])

  // A selected keyword is also dismissible: removing it must keep the model in sync.
  await page.getByRole('button', { name: 'Supprimer test' }).click()
  await expect(selectedTags.getByRole('button')).toHaveCount(1)
  await expect(selectedTags.getByRole('button')).toHaveText(['Supprimer toto'])
  await page.getByTestId('searchable-select-licence').click()
  await page.getByText('Other (Public Domain)').click()
  await clickOutside(page)
  await page.getByTestId('searchable-select-fr-quence-de-mise-jour').click()
  await page.getByRole('option', { name: 'Ponctuelle' }).click()
  await page.getByRole('textbox', { name: 'début' }).fill('1994-04-14')
  await page.getByRole('textbox', { name: 'fin' }).fill('2025-10-01')
  await page.getByTestId('searchable-select-couverture-spatiale').click()
  await page.getByPlaceholder('Rechercher une couverture').fill('france')
  await page.getByText('France Insee : fr').click()
  await clickOutside(page)
  await page.getByTestId('searchable-select-granularit-spatiale').click()
  await page.getByRole('option', { name: 'Pays', exact: true }).click()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Ajouter des fichiers' }).click()
  await page.getByRole('textbox', { name: 'Lien exact vers le fichier' }).click()
  await page.getByRole('textbox', { name: 'Lien exact vers le fichier' }).fill('https://www.google.fr')
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await page.getByRole('group', { name: 'Fichiers' }).getByRole('button').first().click()
  await page.getByRole('textbox', { name: 'Titre *' }).click()
  await page.getByRole('textbox', { name: 'Titre *' }).fill('Google')
  await page.getByLabel('Type *').selectOption('documentation')
  await page.getByTestId('markdown-editor').click()
  await page.getByTestId('markdown-editor').fill('C\'est Google!')
  await clickOutside(page)
  await page.getByTestId('searchable-select-format').click()
  await page.getByRole('option', { name: 'pdf' }).click()
  await clickOutside(page)
  await page.getByTestId('searchable-select-type-mime').click()
  await page.getByRole('option', { name: 'application/pdf' }).click()
  await page.getByTestId('searchable-select-sch-ma').click()
  await page.getByPlaceholder('Rechercher un schéma référenc').fill('irve')
  await page.getByRole('option', { name: 'etalab/schema-irve-statique' }).click()
  await page.getByRole('button', { name: 'Valider' }).click()
  await expect(page.getByLabel('Fichiers')).toContainText('Il est recommandé d\'avoir une description d\'au moins 200 caractères.')
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
  await expect(page.locator('h1')).toContainText('Mon super jeu de données')
  await expect(page.locator('h1')).toContainText('MSJD')
  await expect(page.locator('dl')).toContainText('Other (Public Domain)')
  await page.getByRole('button', { name: 'Qualité des métadonnées' }).click()
  await expect(page.getByText('Formats de fichiers non standards')).toBeVisible()
  // The new explorer opens on the first resource and shows its preview tab.
  await expect(page.getByRole('tabpanel')).toContainText('La taille de ce fichier est inconnue : il est peut-être trop volumineux pour être prévisualisé.')
})
