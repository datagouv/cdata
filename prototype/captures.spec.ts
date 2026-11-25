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
    localStorage.removeItem('proto-pages-playlists-v4')
    sessionStorage.setItem('proto-reset', '1')
  })
})

test('01 page publique d’une playlist', async ({ page }) => {
  await page.goto('/organizations/ministere-de-linterieur/playlists/elections')
  await expect(page.getByRole('heading', { name: 'Élections', level: 2 })).toBeVisible()
  await expect(page.getByText('Résultats des élections municipales 2026')).toBeVisible()
  // Sections : titre et description propres
  await expect(page.getByRole('heading', { name: 'Résultats', level: 3, exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pour analyser les résultats', level: 3 })).toBeVisible()
  await page.getByRole('heading', { name: 'Élections', level: 2 }).scrollIntoViewIfNeeded()
  await capture(page, '01-playlist-publique')
})

test('02 « Présent dans… » dans les informations d’un jeu de l’Insee', async ({ page }) => {
  // Panneau « Informations » de la fiche
  await page.goto('/datasets/caracteristiques-du-corps-electoral/informations')
  const presentIn = page.locator('dt', { hasText: 'Présent dans' })
  await expect(presentIn).toBeVisible()
  await expect(page.getByRole('link', { name: 'Élections', exact: true })).toBeVisible()
  await capture(page, '02-present-dans-fiche')
})

test('02 bis aucune playlist en brouillon dans le lien inverse (RG-5)', async ({ page }) => {
  // Ce jeu de Grand Poitiers n’est que dans une playlist en brouillon.
  await page.goto('/datasets/60d949d479c0e922e65a2e40/informations')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Attendre l’hydratation : le bloc est rendu côté client seulement.
  await page.waitForLoadState('networkidle')
  await expect(page.locator('dt', { hasText: 'Présent dans' })).toHaveCount(0)
})

test('03 onglet Pages et playlists de la page d’organisation', async ({ page }) => {
  await page.goto('/organizations/ministere-de-linterieur/playlists')
  await expect(page.getByRole('link', { name: /^Pages et playlists/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Élections' })).toBeVisible()
  await capture(page, '03-onglet-playlists')
})

test('03 bis pas d’onglet sans page ni playlist publiée (RG-5)', async ({ page }) => {
  // L’Insee n’a ni page ni playlist.
  await page.goto('/organizations/institut-national-de-la-statistique-et-des-etudes-economiques-insee/datasets')
  await expect(page.getByRole('link', { name: /^Jeux de données/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Pages et playlists/ })).toHaveCount(0)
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
  await expect(page).toHaveURL(/\/prototype\/organizations\/54da1f52c751df59f7467389\/playlists$/)
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()
  await capture(page, '04-liste-playlists-admin')
})

test('04 ter un non-membre ne gère pas les playlists (RG-2)', async ({ page }) => {
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/playlists')
  // Par défaut, on est membre du ministère de l’Intérieur.
  await expect(page.getByText(/Vous n’êtes pas membre de Grand Poitiers Open Data/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Créer une playlist' })).toHaveCount(0)
})

test('05 création et publication d’une playlist (P1)', async ({ page }) => {
  await page.goto('/prototype/organizations/534fff91a3a7292c64a77f53/playlists/new')
  await expect(page.getByRole('heading', { name: 'Nouvelle playlist' })).toBeVisible()
  await page.waitForLoadState('networkidle')

  // RG-7 : sans titre, l’enregistrement est refusé
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click()
  await expect(page.getByText('Le titre est obligatoire.')).toBeVisible()

  await page.getByRole('textbox', { name: 'Titre *', exact: true }).fill('Démographie électorale')
  // Le champ met à jour sa valeur en quittant le champ, ce qui efface le message d’erreur.
  await page.keyboard.press('Tab')
  await expect(page.getByText('Le titre est obligatoire.')).toBeHidden()

  // Une section avec son titre et sa description
  await page.getByRole('button', { name: 'Ajouter une section' }).click()
  const section = page.locator('fieldset', { hasText: 'Section 1' })
  await section.getByRole('textbox', { name: /^Titre de la section/ }).fill('Données de l’Insee')
  await section.getByRole('textbox', { name: /^Description de la section/ }).fill('Pour connaître les électeurs et les communes.')
  await page.keyboard.press('Tab')

  // RG-8 : objet d’un autre producteur (Insee), ajouté dans la section
  await section.getByRole('button', { name: 'Ajouter des jeux de données' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox').fill('Populations de référence')
  await dialog.getByRole('option', { name: /Populations de référence/ }).first().click()
  await dialog.getByRole('button', { name: 'Valider' }).click()
  await expect(dialog).toBeHidden()

  await section.getByRole('button', { name: 'Ajouter des jeux de données' }).click()
  await dialog.getByRole('combobox').fill('Caractéristiques du corps électoral')
  await dialog.getByRole('option', { name: /Caractéristiques du corps électoral/ }).first().click()
  await dialog.getByRole('button', { name: 'Valider' }).click()

  await expect(page.getByText('2 éléments', { exact: true })).toBeVisible()
  await expect(page.getByText('Caractéristiques du corps électoral').first()).toBeVisible()
  await capture(page, '05-creation-playlist')

  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page).toHaveURL(/\/prototype\/organizations\/534fff91a3a7292c64a77f53\/playlists$/)
  await expect(page.getByRole('row', { name: /Démographie électorale.*Publiée/ })).toBeVisible()

  // P1.6 : visible sur la page de l’organisation et sur la fiche de l’objet
  await page.goto('/organizations/ministere-de-linterieur/playlists')
  await expect(page.getByRole('link', { name: 'Démographie électorale' })).toBeVisible()
  await page.getByRole('link', { name: 'Démographie électorale' }).click()
  await expect(page.getByRole('heading', { name: 'Données de l’Insee', level: 3 })).toBeVisible()
  await page.goto('/datasets/caracteristiques-du-corps-electoral/informations')
  await expect(page.getByRole('link', { name: 'Démographie électorale' })).toBeVisible()
})

test('06 brouillon de version d’une playlist publiée (P5, RG-4)', async ({ page }) => {
  const publicUrl = '/organizations/ministere-de-linterieur/playlists/elections'
  await page.goto('/prototype/organizations/534fff91a3a7292c64a77f53/playlists/proto-playlist-elections')
  await expect(page.getByRole('heading', { name: 'Élections', level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')

  // Retirer le code officiel géographique, puis enregistrer : brouillon de version
  const cog = page.locator('div.flex.items-center.gap-2', { hasText: 'Code officiel géographique' })
  await cog.getByRole('button', { name: 'Retirer cet élément' }).click()
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click()
  await expect(page.getByText('Modifications non publiées')).toBeVisible()
  await capture(page, '06-brouillon-de-version')

  // RG-4 : la version en ligne n’a pas changé
  await page.goto(publicUrl)
  await expect(page.getByRole('heading', { name: /^Code officiel géographique/ })).toBeVisible()

  // Publication : la nouvelle version remplace la version en ligne
  await page.goto('/prototype/organizations/534fff91a3a7292c64a77f53/playlists/proto-playlist-elections')
  await page.getByRole('button', { name: 'Publier les modifications' }).click()
  await expect(page.getByText('Modifications non publiées')).toBeHidden()
  await page.goto(publicUrl)
  await expect(page.getByRole('heading', { name: /^Populations municipales de 1968 à 2023/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Code officiel géographique/ })).toHaveCount(0)
})

test('06 bis abandonner, dépublier, supprimer (P5)', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept())
  const editUrl = '/prototype/organizations/534fff91a3a7292c64a77f53/playlists/proto-playlist-elections'
  await page.goto(editUrl)
  await page.waitForLoadState('networkidle')

  // Abandon : la version en ligne reste intacte
  const cog = page.locator('div.flex.items-center.gap-2', { hasText: 'Code officiel géographique' })
  await cog.getByRole('button', { name: 'Retirer cet élément' }).click()
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click()
  await page.getByRole('button', { name: 'Abandonner les modifications' }).click()
  await expect(page.getByText('Modifications non publiées')).toBeHidden()
  await expect(page.getByRole('heading', { name: /^Code officiel géographique/ })).toBeVisible()

  // Dépublication : disparaît pour les visiteurs et du lien inverse (RG-5)
  await page.getByRole('button', { name: 'Dépublier' }).click()
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()
  await page.goto('/organizations/ministere-de-linterieur/playlists/elections')
  await expect(page.getByText('Cette playlist n’existe pas ou n’est pas publiée.')).toBeVisible()
  await page.goto('/datasets/caracteristiques-du-corps-electoral/informations')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('dt', { hasText: 'Présent dans' })).toHaveCount(0)

  // Suppression définitive (écart RG-18)
  await page.goto(editUrl)
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page).toHaveURL(/\/playlists$/)
  await expect(page.getByRole('link', { name: 'Élections', exact: true })).toHaveCount(0)
})

async function becomeMemberOf(page: Page, organization: string) {
  await page.goto('/prototype')
  await page.getByLabel('Je suis membre de…').selectOption({ label: organization })
  await page.waitForURL(/\/prototype\/organizations\//)
}

test('07 bloc playlist dans l’éditeur de pages (P2.3, RG-12)', async ({ page }) => {
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages/proto-page-municipales-poitiers')
  await page.waitForLoadState('networkidle')

  // Le bloc de la page référence la playlist de l’Intérieur et affiche sa version publiée
  const existing = page.getByTestId('bloc-PlaylistBloc').first()
  await expect(existing.getByRole('heading', { name: 'Élections', level: 2 })).toBeVisible()
  await expect(existing.getByRole('heading', { name: 'Pour analyser les résultats', level: 3 })).toBeVisible()

  // RG-12 : toutes les playlists publiées, d’autres organisations comprises, jamais les brouillons
  const choices = existing.getByLabel('Playlist', { exact: true })
  await expect(choices.locator('optgroup[label="Ministère de l’Intérieur"] option', { hasText: 'Élections' })).toHaveCount(1)
  await expect(choices.locator('option', { hasText: 'Élections à Poitiers' })).toHaveCount(0)

  // Ajout d’un nouveau bloc playlist depuis le menu « Contenus à la une »
  await page.getByTestId('add-bloc-in-section').last().click()
  await page.getByTestId('add-bloc-PlaylistBloc').click()
  const added = page.getByTestId('bloc-PlaylistBloc').last()
  await added.getByLabel('Playlist', { exact: true }).selectOption({ label: 'Élections' })
  await expect(added.getByRole('heading', { name: 'Élections', level: 2 })).toBeVisible()
  await existing.scrollIntoViewIfNeeded()
  await capture(page, '07-bloc-playlist-editeur')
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

test('09 page publique d’une collectivité (P2.5, P3.1, RG-12)', async ({ page }) => {
  // Onglet « Pages et playlists » : la page publiée, sans la playlist en brouillon (RG-5)
  await page.goto('/organizations/grand-poitiers-open-data/playlists')
  await expect(page.getByRole('link', { name: /^Pages et playlists/ })).toBeVisible()
  await expect(page.getByText('1 page', { exact: true })).toBeVisible()
  await expect(page.getByText('Élections à Poitiers')).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await capture(page, '09-onglet-pages-et-playlists')
  await page.getByRole('link', { name: 'Les élections municipales sur notre territoire' }).click()

  await expect(page).toHaveURL(/\/organizations\/grand-poitiers-open-data\/pages\/elections-municipales-sur-notre-territoire$/)
  await expect(page.getByRole('heading', { name: 'Les élections municipales sur notre territoire', level: 2 })).toBeVisible()
  await expect(page.getByText(/Les élections municipales désignent les conseillers municipaux/)).toBeVisible()
  // RG-12, CL-14 : la playlist de l’Intérieur, dans sa version publiée en cours
  const bloc = page.getByTestId('bloc-PlaylistBloc')
  await expect(bloc.getByText('Playlist · Ministère de l’Intérieur')).toBeVisible()
  await expect(bloc.getByRole('heading', { name: 'Pour analyser les résultats', level: 3 })).toBeVisible()
  await expect(bloc.getByText('Résultats des élections municipales 2026').first()).toBeVisible()
  await expect(page.locator('[data-blocs-save-bar]')).toHaveCount(0)
  await capture(page, '09-page-publique')

  await bloc.getByRole('link', { name: 'Voir la playlist' }).click()
  await expect(page).toHaveURL(/\/organizations\/ministere-de-linterieur\/playlists\/elections$/)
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
  await page.goto('/organizations/grand-poitiers-open-data/playlists')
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
  await expect(preview.getByRole('heading', { name: 'Pour analyser les résultats', level: 3 })).toBeVisible()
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
  await expect(page.getByRole('link', { name: /^Pages et playlists/ })).toHaveCount(0)

  // P5.4 : supprimer
  await page.goto(editorUrl)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page).toHaveURL(/\/pages$/)
  await expect(page.getByRole('row', { name: /Les élections municipales sur notre territoire/ })).toHaveCount(0)
})

test('11 éléments indisponibles, vue visiteur (P6.1-2, RG-16, CL-1, CL-3)', async ({ page }) => {
  // Scénario : municipales 2020 T1 « supprimé », candidatures 2020 « privé », municipales 2008 « archivé »
  await page.goto('/organizations/ministere-de-linterieur/playlists/elections')
  await expect(page.getByRole('heading', { name: 'Élections', level: 2 })).toBeVisible()
  await expect(page.getByText('9 éléments', { exact: true })).toBeVisible()
  // RG-16, CL-1 : supprimé et privé masqués, sans trace pour le visiteur
  await expect(page.getByText('Elections municipales 2020 - résultats 1er tour')).toHaveCount(0)
  await expect(page.getByText('Elections municipales 2020 - Candidatures au 1er tour')).toHaveCount(0)
  // CL-3 : archivé affiché avec son badge
  const archived = page.getByRole('listitem').filter({ hasText: 'Elections municipales 2008 – Résultats' })
  await expect(archived.getByText('Archivé')).toBeVisible()
  await archived.scrollIntoViewIfNeeded()
  await capture(page, '11-indisponibles-vue-visiteur')

  // Même règle dans le bloc playlist d’une page
  await page.goto('/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire')
  const bloc = page.getByTestId('bloc-PlaylistBloc')
  await expect(bloc.getByText('9 éléments', { exact: true })).toBeVisible()
  await expect(bloc.getByText('Elections municipales 2020 - résultats 1er tour')).toHaveCount(0)
  await expect(bloc.getByText('Archivé')).toBeVisible()

  // Le seul élément encore visible de « Candidatures » devient indisponible : la section disparaît pour les visiteurs
  await page.goto('/prototype')
  await page.getByLabel('État simulé de Elections municipales 2026 - Listes candidates au premier tour').selectOption({ label: 'Supprimé' })
  await capture(page, '11-etats-simules')
  await page.goto('/organizations/ministere-de-linterieur/playlists/elections')
  await expect(page.getByText('8 éléments', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Résultats', level: 3, exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Candidatures', level: 3 })).toHaveCount(0)
})

test('12 éléments indisponibles, vue membre : signaler, retirer, réapparaître (P6.3-4, RG-16, CL-2)', async ({ page }) => {
  const editorUrl = '/prototype/organizations/534fff91a3a7292c64a77f53/playlists/proto-playlist-elections'
  const publicUrl = '/organizations/ministere-de-linterieur/playlists/elections'
  await page.goto(editorUrl)
  await page.waitForLoadState('networkidle')

  // P6.3 : signalés aux membres, avec leur nom et ce qu’en voient les visiteurs
  const summary = page.getByTestId('unavailable-summary')
  await expect(summary.getByText('2 éléments indisponibles')).toBeVisible()
  await expect(summary.getByText('Les visiteurs voient 9 éléments sur 11.', { exact: false })).toBeVisible()
  const unavailable = page.getByTestId('unavailable-element')
  await expect(unavailable).toHaveCount(2)
  await expect(unavailable.filter({ hasText: 'Elections municipales 2020 - résultats 1er tour' })).toBeVisible()
  await expect(unavailable.filter({ hasText: 'Elections municipales 2020 - Candidatures au 1er tour' })).toBeVisible()
  await unavailable.first().scrollIntoViewIfNeeded()
  await capture(page, '12-indisponibles-vue-membre')

  // P6.4, CL-2 : l’objet privé redevient public, il réapparaît sans action des membres
  await page.goto('/prototype')
  await page.getByLabel('État simulé de Elections municipales 2020 - Candidatures au 1er tour').selectOption({ label: 'Comme sur data.gouv.fr' })
  await page.goto(publicUrl)
  await expect(page.getByText('10 éléments', { exact: true })).toBeVisible()
  await expect(page.getByText('Elections municipales 2020 - Candidatures au 1er tour')).toBeVisible()
  await page.goto(editorUrl)
  await page.waitForLoadState('networkidle')
  await expect(page.getByTestId('unavailable-summary').getByText('1 élément indisponible')).toBeVisible()

  // P6.3 : le membre retire l’élément supprimé, puis publie
  const deleted = page.locator('div.flex.items-center.gap-2', { has: page.getByTestId('unavailable-element') })
  await deleted.getByRole('button', { name: 'Retirer cet élément' }).click()
  await expect(page.getByTestId('unavailable-summary')).toHaveCount(0)
  await page.getByRole('button', { name: 'Publier les modifications' }).click()
  await expect(page.getByText('Modifications publiées', { exact: false })).toBeVisible()
  await page.goto('/prototype')
  await expect(page.getByLabel('État simulé de Elections municipales 2020 - résultats 1er tour')).toHaveCount(0)
  await page.goto(publicUrl)
  await expect(page.getByText('10 éléments', { exact: true })).toBeVisible()
})

test('13 playlist dépubliée intégrée dans une page (RG-17, CL-4)', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept())
  const pageUrl = '/organizations/grand-poitiers-open-data/pages/elections-municipales-sur-notre-territoire'

  // L’Intérieur dépublie sa playlist « Élections »
  await page.goto('/prototype/organizations/534fff91a3a7292c64a77f53/playlists/proto-playlist-elections')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Dépublier' }).click()
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()

  // Visiteur de la page de Grand Poitiers : le bloc a disparu, le reste de la page est intact
  await page.goto(pageUrl)
  await expect(page.getByRole('heading', { name: 'Les élections municipales sur notre territoire', level: 2 })).toBeVisible()
  await expect(page.getByText(/Les élections municipales désignent les conseillers municipaux/)).toBeVisible()
  await expect(page.getByText('Playlist · Ministère de l’Intérieur')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Voir la playlist' })).toHaveCount(0)
  await capture(page, '13-playlist-depubliee-vue-visiteur')

  // RG-17 : plus de lien « Présent dans… » sur la fiche
  await page.goto('/datasets/caracteristiques-du-corps-electoral/informations')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(page.locator('dt', { hasText: 'Présent dans' })).toHaveCount(0)

  // Membre de Grand Poitiers : signalement en haut de l’éditeur et dans le bloc
  await becomeMemberOf(page, 'Grand Poitiers Open Data')
  await page.goto('/prototype/organizations/54da1f52c751df59f7467389/pages/proto-page-municipales-poitiers')
  await page.waitForLoadState('networkidle')
  await expect(page.getByTestId('hidden-playlist-blocs').getByText('1 bloc playlist masqué aux visiteurs')).toBeVisible()
  const bloc = page.getByTestId('bloc-PlaylistBloc')
  await expect(bloc.getByText('La playlist de ce bloc n’est plus publiée', { exact: false })).toBeVisible()
  // Le bloc ne propose plus la playlist dépubliée
  await expect(bloc.getByLabel('Playlist', { exact: true }).locator('option', { hasText: /^Élections$/ })).toHaveCount(0)
  await page.setViewportSize({ width: 1280, height: 1300 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${CAPTURES}/13-playlist-depubliee-vue-membre.png` })
  await page.setViewportSize({ width: 1280, height: 900 })

  // L’Intérieur republie : le bloc réapparaît sans action de Grand Poitiers
  await becomeMemberOf(page, 'Ministère de l’Intérieur')
  await page.goto('/prototype/organizations/534fff91a3a7292c64a77f53/playlists/proto-playlist-elections')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await page.goto(pageUrl)
  await expect(page.getByText('Playlist · Ministère de l’Intérieur')).toBeVisible()
})
