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
    localStorage.removeItem('proto-pages-v1')
    sessionStorage.setItem('proto-reset', '1')
  })
})

async function becomeMemberOf(page: Page, organization: string) {
  await page.goto('/prototype')
  await page.getByLabel('Je suis membre de…').selectOption({ label: organization })
  await page.waitForURL(/\/prototype\/organizations\//)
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
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages')
  await expect(page.getByText(/Vous n’êtes pas membre de Grand Poitiers Open Data/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Créer une page' })).toHaveCount(0)
})

test('07 l’éditeur de pages ne propose pas de bloc playlist (P2.3)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages/proto-page-municipales-poitiers')
  await page.waitForLoadState('networkidle')
  await expect(page.getByTestId('bloc-DatasetBloc')).toHaveCount(4)
  await page.getByTestId('add-bloc-in-section').last().click()
  await expect(page.getByTestId('add-bloc-DatasetBloc')).toBeVisible()
  await expect(page.getByTestId('add-bloc-PlaylistBloc')).toHaveCount(0)
})

test('08 création d’une page : titre, URL, description (P2.1-4, RG-10, CL-7)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  // Entrée « Pages » du menu d’administration de l’organisation
  const pagesLink = page.locator('a[href="/prototype/organizations/54da1f52c751df59f7467389/pages"]').first()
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

  await slug.fill('elections-municipales-2026')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page).toHaveURL(/\/prototype\/organizations\/54da1f52c751df59f7467389\/pages\/proto-page-/)
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()

  // RG-10 : la publication est refusée sans description
  await page.getByRole('switch', { name: 'Publier la page' }).click()
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.getByText('La description est obligatoire pour publier la page.')).toBeVisible()
  // Fenêtre haute : la barre de sauvegarde, fixe, reste en bas de la capture au lieu de couvrir le formulaire
  await page.setViewportSize({ width: 1280, height: 1400 })
  await capture(page, '08-editeur-page')
  await page.setViewportSize({ width: 1280, height: 900 })

  await page.getByRole('textbox', { name: /^Description/ }).fill('Résultats et candidatures des municipales 2026 dans les communes de Grand Poitiers.')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.getByText('Publiée', { exact: true })).toBeVisible()

  await pagesLink.click()
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire.*Publiée/ })).toHaveCount(2)
})

test('09 page publique d’une collectivité (P2.5, P3.1)', async ({ page }) => {
  // Onglet « Pages » : la page publiée
  await page.goto('/organizations/grand-poitiers-open-data/pages')
  await expect(page.getByRole('link', { name: /^Pages/ })).toBeVisible()
  await expect(page.getByText('1 page', { exact: true })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await capture(page, '09-onglet-pages')
  await page.getByRole('link', { name: 'Les élections municipales sur notre territoire' }).click()

  await expect(page).toHaveURL(/\/organizations\/grand-poitiers-open-data\/pages\/elections-municipales-sur-notre-territoire$/)
  await expect(page.getByRole('heading', { name: 'Les élections municipales sur notre territoire', level: 2 })).toBeVisible()
  await expect(page.getByText(/Les élections municipales désignent les conseillers municipaux/)).toBeVisible()
  // Blocs jeu de données existants : résultats et candidatures de l’Intérieur, corps électoral de l’Insee
  await expect(page.getByTestId('bloc-DatasetBloc')).toHaveCount(4)
  await expect(page.getByText('Elections municipales 2026 - Résultats du premier tour')).toBeVisible()
  await expect(page.getByText('Caractéristiques du corps électoral')).toBeVisible()
  await expect(page.locator('[data-blocs-save-bar]')).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await capture(page, '09-page-publique')
})

test('09 ter pas d’onglet sans page publiée (RG-5)', async ({ page }) => {
  // L’Insee n’a pas de page.
  await page.goto('/organizations/institut-national-de-la-statistique-et-des-etudes-economiques-insee/datasets')
  await expect(page.getByRole('link', { name: /^Jeux de données/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Pages/ })).toHaveCount(0)
})

test('09 bis une page en brouillon n’est pas publique (RG-3)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages/new')
  await page.waitForLoadState('networkidle')
  await page.getByRole('textbox', { name: 'Titre *', exact: true }).fill('Bureaux de vote')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page).toHaveURL(/\/pages\/proto-page-/)
  await page.goto('/organizations/grand-poitiers-open-data/pages/bureaux-de-vote')
  await expect(page.getByText('Cette page n’existe pas ou n’est pas publiée.')).toBeVisible()
  await page.goto('/organizations/grand-poitiers-open-data/pages')
  await expect(page.getByText('1 page', { exact: true })).toBeVisible()
  await expect(page.getByText('Bureaux de vote')).toHaveCount(0)
})

test('10 états d’une page : brouillon de version, aperçu, dépublier, supprimer (P5, RG-3, RG-4)', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept())
  const publicUrl = '/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire'
  const editorUrl = '/prototype/organizations/54da1f52c751df59f7467389/pages/proto-page-municipales-poitiers'
  const newHeadline = 'Résultats, candidatures et chiffres clés des municipales 2026, commune par commune.'
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto(editorUrl)
  await page.waitForLoadState('networkidle')

  // RG-4 : modifier une page publiée crée un brouillon de version
  await page.getByRole('textbox', { name: /^Description/ }).fill(newHeadline)
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Sauvegarder' }).click()
  await expect(page.getByText('Modifications non publiées', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Abandonner les modifications' })).toBeVisible()
  // Haut de l’éditeur seulement, une fois le message de confirmation parti : la page est trop longue pour une capture pleine page lisible
  await page.getByRole('button', { name: 'Close toast' }).click()
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
  await page.setViewportSize({ width: 1280, height: 1300 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${CAPTURES}/10-brouillon-de-version-page.png` })
  await page.setViewportSize({ width: 1280, height: 900 })

  // La version en ligne ne change pas
  await page.goto(publicUrl)
  await expect(page.getByText(/^Résultats, candidatures et chiffres clés des élections municipales à Poitiers/)).toBeVisible()
  await expect(page.getByText(newHeadline)).toHaveCount(0)

  // Aperçu des modifications enregistrées
  await page.goto(editorUrl)
  await page.getByRole('button', { name: 'Prévisualiser' }).click()
  const preview = page.getByTestId('page-preview')
  await expect(preview.getByText(newHeadline)).toBeVisible()
  await expect(preview.getByTestId('bloc-DatasetBloc')).toHaveCount(4)
  await capture(page, '10-apercu-page')

  // Liste : publiée avec modifications, et un nouveau brouillon
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages/new')
  await page.waitForLoadState('networkidle')
  await page.getByRole('textbox', { name: 'Titre *', exact: true }).fill('Bureaux de vote')
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Créer la page' }).click()
  await expect(page).toHaveURL(/\/pages\/proto-page-/)
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages')
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire.*Publiée.*Modifications non publiées/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Bureaux de vote.*Brouillon/ })).toBeVisible()
  await capture(page, '10-etats-pages-liste')

  // P5.2 : abandonner les modifications
  await page.goto(editorUrl)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Abandonner les modifications' }).click()
  await expect(page.getByText('Modifications non publiées', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: /^Description/ })).toHaveValue(/^Résultats, candidatures et chiffres clés des élections municipales/)

  // P5.3 : dépublier, la page disparaît pour les visiteurs
  await page.getByRole('button', { name: 'Dépublier' }).click()
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()
  await page.goto(publicUrl)
  await expect(page.getByText('Cette page n’existe pas ou n’est pas publiée.')).toBeVisible()
  await expect(page.getByRole('link', { name: /^Pages/ })).toHaveCount(0)

  // P5.4 : supprimer
  await page.goto(editorUrl)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page).toHaveURL(/\/pages$/)
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire/ })).toHaveCount(0)
})
