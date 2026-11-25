// PROTOTYPE pages-playlists : une capture par écran, dans docs/prototype/captures/.
import { test, expect, type Page } from '@playwright/test'

const CAPTURES = 'docs/prototype/captures'

async function capture(page: Page, name: string) {
  // Une capture pleine page prise après un défilement laisse un blanc en haut.
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${CAPTURES}/${name}.png`, fullPage: true })
}

test.beforeEach(async ({ page }) => {
  // Chaque capture part des fixtures, sans les modifications de démo.
  // Une seule fois par test : les navigations suivantes gardent les modifications faites pendant le test.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('proto-reset')) return
    localStorage.removeItem('proto-pages-playlists-v2')
    sessionStorage.setItem('proto-reset', '1')
  })
})

test('01 page publique d’une playlist', async ({ page }) => {
  await page.goto('/organizations/ministere-de-linterieur/playlists/elections')
  await expect(page.getByRole('heading', { name: 'Élections', level: 2 })).toBeVisible()
  await expect(page.getByText('Résultats des élections municipales 2026')).toBeVisible()
  await page.getByRole('heading', { name: 'Élections', level: 2 }).scrollIntoViewIfNeeded()
  await capture(page, '01-playlist-publique')
})

test('02 « Présent dans… » sur la fiche d’un jeu de l’Insee', async ({ page }) => {
  await page.goto('/datasets/caracteristiques-du-corps-electoral')
  const presentIn = page.locator('dt', { hasText: 'Présent dans' })
  await expect(presentIn).toBeVisible()
  await expect(page.getByRole('link', { name: 'Élections', exact: true })).toBeVisible()
  await capture(page, '02-present-dans-fiche')
})

test('02 bis aucune playlist en brouillon dans le lien inverse (RG-5)', async ({ page }) => {
  // Ce jeu de Grand Poitiers n’est que dans une playlist en brouillon.
  await page.goto('/datasets/60d949d479c0e922e65a2e40')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Attendre l’hydratation : le bloc est rendu côté client seulement.
  await page.waitForLoadState('networkidle')
  await expect(page.locator('dt', { hasText: 'Présent dans' })).toHaveCount(0)
})

test('03 onglet Playlists de la page d’organisation', async ({ page }) => {
  await page.goto('/organizations/ministere-de-linterieur/playlists')
  await expect(page.getByRole('link', { name: /^Playlists/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Élections' })).toBeVisible()
  await capture(page, '03-onglet-playlists')
})

test('03 bis pas d’onglet sans playlist publiée (RG-5)', async ({ page }) => {
  // Grand Poitiers n’a qu’une playlist en brouillon.
  await page.goto('/organizations/grand-poitiers-open-data/datasets')
  await expect(page.getByRole('link', { name: /^Jeux de données/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Playlists/ })).toHaveCount(0)
})

test('04 accueil du prototype', async ({ page }) => {
  const errors: Array<string> = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/prototype')
  await expect(page.getByRole('heading', { name: 'Pages et playlists des organisations' })).toBeVisible()
  await expect(page.getByLabel('État simulé de Elections municipales 2008 – Résultats')).toHaveValue('archived')
  expect(errors).toEqual([])
  await capture(page, '04-accueil-prototype')
})

test('04 bis liste des playlists de l’organisation, côté membre', async ({ page }) => {
  await page.goto('/prototype')
  await page.getByLabel('Je suis membre de…').selectOption({ label: 'Grand Poitiers Open Data' })
  await expect(page).toHaveURL(/\/prototype\/organizations\/grand-poitiers-open-data\/playlists$/)
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()
  await capture(page, '04-liste-playlists-admin')
})

test('04 ter un non-membre ne gère pas les playlists (RG-2)', async ({ page }) => {
  await page.goto('/prototype/organizations/grand-poitiers-open-data/playlists')
  // Par défaut, on est membre du ministère de l’Intérieur.
  await expect(page.getByText(/Vous n’êtes pas membre de Grand Poitiers Open Data/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Créer une playlist' })).toHaveCount(0)
})

test('05 création et publication d’une playlist (P1)', async ({ page }) => {
  await page.goto('/prototype/organizations/ministere-de-linterieur/playlists/new')
  await expect(page.getByRole('heading', { name: 'Nouvelle playlist' })).toBeVisible()
  await page.waitForLoadState('networkidle')

  // RG-7 : sans titre, l’enregistrement est refusé
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click()
  await expect(page.getByText('Le titre est obligatoire.')).toBeVisible()

  await page.getByRole('textbox', { name: /^Titre/ }).fill('Démographie électorale')
  // Le champ met à jour sa valeur en quittant le champ, ce qui efface le message d’erreur.
  await page.keyboard.press('Tab')
  await expect(page.getByText('Le titre est obligatoire.')).toBeHidden()

  // RG-8 : objet d’un autre producteur (Insee)
  await page.getByRole('button', { name: 'Ajouter des jeux de données' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox').fill('Populations de référence')
  await dialog.getByRole('option', { name: /Populations de référence/ }).first().click()
  await dialog.getByRole('button', { name: 'Valider' }).click()
  await expect(dialog).toBeHidden()

  await page.getByRole('button', { name: 'Ajouter des jeux de données' }).click()
  await dialog.getByRole('combobox').fill('Caractéristiques du corps électoral')
  await dialog.getByRole('option', { name: /Caractéristiques du corps électoral/ }).first().click()
  await dialog.getByRole('button', { name: 'Valider' }).click()

  await expect(page.getByText('2 éléments', { exact: true })).toBeVisible()
  await expect(page.getByText('Caractéristiques du corps électoral').first()).toBeVisible()
  await capture(page, '05-creation-playlist')

  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page).toHaveURL(/\/prototype\/organizations\/ministere-de-linterieur\/playlists$/)
  await expect(page.getByRole('row', { name: /Démographie électorale.*Publiée/ })).toBeVisible()

  // P1.6 : visible sur la page de l’organisation et sur la fiche de l’objet
  await page.goto('/organizations/ministere-de-linterieur/playlists')
  await expect(page.getByRole('link', { name: 'Démographie électorale' })).toBeVisible()
  await page.goto('/datasets/caracteristiques-du-corps-electoral')
  await expect(page.getByRole('link', { name: 'Démographie électorale' })).toBeVisible()
})
