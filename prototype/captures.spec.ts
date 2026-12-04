// PROTOTYPE pages-playlists : une capture par écran, dans docs/prototype/captures/.
import { test, expect, type Page } from '@playwright/test'

const CAPTURES = 'docs/prototype/captures'
const POITIERS = '54da1f52c751df59f7467389'
const PUBLIC_URL = '/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire'
const SETTINGS_URL = `/prototype/organizations/${POITIERS}/pages/proto-page-municipales-poitiers`
// Image d’exemple pour la couverture, prise dans le dépôt
const COVER = 'public/nuxt_images/senatoriales.png'

async function capture(page: Page, name: string) {
  // Une capture pleine page prise après un défilement laisse un blanc en haut.
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${CAPTURES}/${name}.png`, fullPage: true })
}

// Haut de la page seulement, pour une page trop longue ou une barre de sauvegarde fixe
async function captureTop(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${CAPTURES}/${name}.png` })
}

test.beforeEach(async ({ page }) => {
  // Chaque capture part des fixtures, sans les modifications de démo.
  // Une seule fois par test : les navigations suivantes gardent les modifications faites pendant le test.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('proto-reset')) return
    localStorage.removeItem('proto-pages-v1')
    sessionStorage.setItem('proto-reset', '1')
  })
})

async function becomeMemberOf(page: Page, organization: string) {
  await page.goto('/prototype')
  await page.getByLabel('Je suis membre de…').selectOption({ label: organization })
  await page.waitForURL(/\/prototype\/organizations\//)
}

async function becomeVisitor(page: Page) {
  await page.goto('/prototype')
  await page.getByLabel('Je suis membre de…').selectOption({ label: 'Aucune organisation (visiteur)' })
  await page.waitForLoadState('networkidle')
}

// Ajoute une section et un bloc titre, dans une page en cours de modification
async function addTitleBloc(page: Page) {
  await page.getByRole('button', { name: 'Ajouter une section' }).last().click()
  await page.getByTestId('add-bloc-in-section').last().click()
  await page.getByTestId('add-bloc-TitleBloc').click()
}

test('04 accueil du prototype', async ({ page }) => {
  const errors: Array<string> = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/prototype')
  await expect(page.getByRole('heading', { name: 'Pages des organisations' })).toBeVisible()
  // Plus d’entrée « Playlists » dans le menu d’administration
  await expect(page.getByRole('link', { name: 'Pages', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Playlists' })).toHaveCount(0)
  expect(errors).toEqual([])
  await capture(page, '04-accueil-prototype')
})

test('04 bis un non-membre ne gère pas les pages (RG-2)', async ({ page }) => {
  await becomeMemberOf(page, 'Ministère de l’Intérieur')
  await page.goto(`/prototype/organizations/${POITIERS}/pages`)
  await expect(page.getByText(/Vous n’êtes pas membre de Grand Poitiers Open Data/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Créer une page' })).toHaveCount(0)
  // Ni modification sur la page elle-même
  await page.goto(PUBLIC_URL)
  await expect(page.getByRole('heading', { name: 'Les élections municipales sur notre territoire', level: 1 })).toBeVisible()
  await expect(page.getByTestId('page-mode-switch')).toHaveCount(0)
})

test('07 modifier le contenu sur la page, sans bloc playlist (P2.3)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto(PUBLIC_URL)
  // Comme la présentation d’organisation : bascule « Modifier / Prévisualiser »
  await page.getByTestId('page-mode-switch').getByRole('button', { name: 'Modifier' }).click()
  await expect(page).toHaveURL(/\?edit=true$/)
  await expect(page.locator('[data-blocs-save-bar]')).toBeVisible()
  await expect(page.getByTestId('bloc-DatasetBloc')).toHaveCount(4)
  await page.getByTestId('add-bloc-in-section').last().click()
  await expect(page.getByTestId('add-bloc-DatasetBloc')).toBeVisible()
  await expect(page.getByTestId('add-bloc-PlaylistBloc')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await captureTop(page, '07-edition-sur-la-page')
})

test('08 création d’une page : titre, URL, description (P2.1-4, RG-10, CL-7)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  // Entrée « Pages » du menu d’administration de l’organisation
  const pagesLink = page.locator(`a[href="/prototype/organizations/${POITIERS}/pages"]`).first()
  await pagesLink.click()
  await expect(page.getByRole('heading', { name: 'Pages', level: 1 })).toBeVisible()
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire.*Publiée/ })).toBeVisible()
  await capture(page, '08-liste-pages')

  await page.getByRole('link', { name: 'Créer une page' }).click()
  await expect(page.getByRole('heading', { name: 'Nouvelle page' })).toBeVisible()
  await page.waitForLoadState('networkidle')

  // Titre obligatoire, même en brouillon
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page.getByText('Le titre est obligatoire.')).toBeVisible()

  // L’URL est proposée d’après le titre
  const slug = page.getByRole('textbox', { name: /^URL/ })
  await page.getByRole('textbox', { name: 'Titre *', exact: true }).fill('Les élections municipales sur notre territoire')
  await page.keyboard.press('Tab')
  await expect(slug).toHaveValue('les-elections-municipales-sur-notre-territoire')

  // CL-7 : une URL déjà prise dans l’organisation est refusée
  await slug.fill('elections-municipales-sur-notre-territoire')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page.getByText(/utilise déjà l’adresse « elections-municipales-sur-notre-territoire »/)).toBeVisible()
  await capture(page, '08-creation-page')

  // Création : on arrive sur la page elle-même, en modification, comme une présentation pas encore configurée
  await slug.fill('elections-municipales-2026')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page).toHaveURL(/\/organizations\/grand-poitiers-open-data\/pages\/elections-municipales-2026\?edit=true$/)
  // Page pleine : elle naît avec son titre en premier bloc, qui sert de titre de page
  await expect(page.getByTestId('bloc-TitleBloc')).toHaveCount(1)
  await expect(page.getByTestId('bloc-TitleBloc').getByRole('textbox').first()).toHaveText('Les élections municipales sur notre territoire')
  await expect(page.getByText(/^Brouillon : seuls les membres/)).toBeVisible()
  await addTitleBloc(page)

  // RG-10 : la publication est refusée sans description ; les blocs restent en modification
  await page.getByRole('switch', { name: 'Publier la page' }).click()
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.getByText(/La page ne peut pas être publiée : La description est obligatoire pour publier la page\./)).toBeVisible()
  await expect(page.locator('[data-blocs-save-bar]')).toBeVisible()
  await captureTop(page, '08-publication-refusee')

  // Enregistrer en brouillon, puis compléter les paramètres
  await page.getByRole('switch', { name: 'Publier la page' }).click()
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.locator('[data-blocs-save-bar]')).toHaveCount(0)
  await page.getByRole('link', { name: 'Paramètres' }).click()
  await expect(page.getByRole('heading', { name: 'Paramètres de la page', level: 1 })).toBeVisible()
  await page.getByRole('textbox', { name: /^Description/ }).fill('Résultats et candidatures des municipales 2026 dans les communes de Grand Poitiers.')
  await page.keyboard.press('Tab')
  // Couverture, comme un article : affichée dans la carte de l’onglet « Pages »
  await page.locator('input[type="file"]').setInputFiles(COVER)
  await expect(page.getByRole('button', { name: 'Retirer la couverture' })).toBeVisible()
  await capture(page, '08-parametres-page')
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  // Publication depuis la barre de sauvegarde de la page
  await page.getByRole('link', { name: 'Modifier le contenu' }).click()
  await expect(page.locator('[data-blocs-save-bar]')).toBeVisible()
  await page.getByRole('switch', { name: 'Publier la page' }).click()
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.locator('[data-blocs-save-bar]')).toHaveCount(0)
  await expect(page.getByText(/^Brouillon : seuls les membres/)).toHaveCount(0)

  await page.goto(`/prototype/organizations/${POITIERS}/pages`)
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire.*Publiée/ })).toHaveCount(2)
})

test('09 page publique d’une collectivité (P2.5, P3.1)', async ({ page }) => {
  await becomeVisitor(page)
  // Onglet « Pages » : une carte par page, comme les autres onglets
  await page.goto('/organizations/grand-poitiers-open-data/pages')
  await expect(page.getByRole('link', { name: /^Pages/ })).toBeVisible()
  await expect(page.getByText('1 page', { exact: true })).toBeVisible()
  // La carte montre la couverture de la page
  await expect(page.locator('article img[src="/illustrations/_elected.svg"]')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await capture(page, '09-onglet-pages')
  await page.getByRole('link', { name: 'Les élections municipales sur notre territoire' }).click()

  // Page à part entière, en page pleine : ni l’en-tête ni les onglets de l’organisation ; le premier bloc titre est le titre de la page
  await expect(page).toHaveURL(/\/organizations\/grand-poitiers-open-data\/pages\/elections-municipales-sur-notre-territoire$/)
  await expect(page.getByRole('heading', { name: 'Les élections municipales sur notre territoire', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Jeux de données/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Grand Poitiers Open Data' }).first()).toBeVisible()
  // Métadonnées au-dessus du titre : organisation et date de la version en ligne
  const meta = page.getByTestId('page-meta')
  await expect(meta.getByRole('link', { name: /Grand Poitiers Open Data/ })).toBeVisible()
  await expect(meta.getByText(/^Mise à jour le 24 novembre 2026/)).toBeVisible()
  await expect(page.getByText(/Les élections municipales désignent les conseillers municipaux/)).toBeVisible()
  // Blocs jeu de données existants : résultats et candidatures de l’Intérieur, corps électoral de l’Insee
  await expect(page.getByTestId('bloc-DatasetBloc')).toHaveCount(4)
  await expect(page.getByText('Elections municipales 2026 - Résultats du premier tour')).toBeVisible()
  await expect(page.getByText('Caractéristiques du corps électoral')).toBeVisible()
  // Un visiteur ne modifie rien
  await expect(page.getByTestId('page-mode-switch')).toHaveCount(0)
  await expect(page.locator('[data-blocs-save-bar]')).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await capture(page, '09-page-publique')
})

test('09 bis une page en brouillon n’est pas publique (RG-3)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto(`/prototype/organizations/${POITIERS}/pages/new`)
  await page.waitForLoadState('networkidle')
  await page.getByRole('textbox', { name: 'Titre *', exact: true }).fill('Bureaux de vote')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page).toHaveURL(/\/pages\/bureaux-de-vote\?edit=true$/)
  await becomeVisitor(page)
  await page.goto('/organizations/grand-poitiers-open-data/pages/bureaux-de-vote')
  await expect(page.getByText('Cette page n’existe pas ou n’est pas publiée.')).toBeVisible()
  await page.goto('/organizations/grand-poitiers-open-data/pages')
  await expect(page.getByText('1 page', { exact: true })).toBeVisible()
  await expect(page.getByText('Bureaux de vote')).toHaveCount(0)
})

test('09 ter pas d’onglet sans page publiée (RG-5)', async ({ page }) => {
  // L’Insee n’a pas de page.
  await page.goto('/organizations/institut-national-de-la-statistique-et-des-etudes-economiques-insee/datasets')
  await expect(page.getByRole('link', { name: /^Jeux de données/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Pages/ })).toHaveCount(0)
})

test('10 états d’une page : brouillon de version, aperçu, dépublier, supprimer (P5, RG-3, RG-4)', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept())
  await becomeMemberOf(page, 'Grand Poitiers Open Data')

  // RG-4 : modifier une page publiée crée un brouillon de version
  await page.goto(`${PUBLIC_URL}?edit=true`)
  await expect(page.locator('[data-blocs-save-bar]')).toBeVisible()
  await addTitleBloc(page)
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.getByText('Modifications non publiées', { exact: true })).toBeVisible()
  // Aperçu : les membres voient la dernière version enregistrée (le titre de la page, plus le nouveau)
  await expect(page.getByTestId('bloc-TitleBloc')).toHaveCount(2)
  await page.getByRole('button', { name: 'Close toast' }).click()
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
  await captureTop(page, '10-brouillon-de-version-page')

  // La version en ligne ne change pas pour les visiteurs
  await becomeVisitor(page)
  await page.goto(PUBLIC_URL)
  await expect(page.getByRole('heading', { name: 'Les élections municipales sur notre territoire', level: 1 })).toBeVisible()
  await expect(page.getByTestId('bloc-TitleBloc')).toHaveCount(1)

  // Liste : publiée avec modifications
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire.*Publiée.*Modifications non publiées/ })).toBeVisible()
  await capture(page, '10-etats-pages-liste')

  // P5.2 : abandonner les modifications, depuis la page
  await page.goto(PUBLIC_URL)
  await page.getByRole('button', { name: 'Abandonner les modifications' }).click()
  await expect(page.getByText('Modifications non publiées', { exact: true })).toHaveCount(0)
  await expect(page.getByTestId('bloc-TitleBloc')).toHaveCount(1)

  // P5.3 : dépublier, depuis les paramètres ; la page disparaît pour les visiteurs
  await page.goto(SETTINGS_URL)
  await page.getByRole('button', { name: 'Dépublier' }).click()
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()
  await becomeVisitor(page)
  await page.goto(PUBLIC_URL)
  await expect(page.getByText('Cette page n’existe pas ou n’est pas publiée.')).toBeVisible()
  await page.goto('/organizations/grand-poitiers-open-data/datasets')
  await expect(page.getByRole('link', { name: /^Jeux de données/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Pages/ })).toHaveCount(0)

  // P5.4 : supprimer
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto(SETTINGS_URL)
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page).toHaveURL(/\/pages$/)
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire/ })).toHaveCount(0)
})
