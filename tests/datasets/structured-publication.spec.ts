import { readFileSync } from 'node:fs'
import * as path from 'node:path'
import type { Page } from '@playwright/test'
import type { Dataset } from '@datagouv/components-next'
import { test, expect } from '../base'
import { API_BASE, createDataset, createOrganization, deleteDatasets, deleteOrganizations, gotoHydrated, holdRequests, type ApiDataset, type ApiOrganization } from '../helpers'

// These tests replay the situation reported in datagouv/data.gouv.fr#2060 with the very
// files it was reported with: a washing machine durability record, exported as CSV
// (comma and semicolon), XLSX and ODS.
//
// The catalog, the schema definitions and Validata are stubbed. What is under test is
// what the wizard does with an answer, not the services producing it, and stubbing lets
// a test state the exact validation report it works against instead of discovering it.

const FIXTURES = path.join(import.meta.dirname, '../fixtures/structured-publication')

const fixture = (name: string) => path.join(FIXTURES, name)

const SCHEMA_HOST = 'https://schema.test.local'

// Opening a file parses it, builds the whole table and only then validates it: on a busy
// CPU, Firefox takes over 5 s to get there with the 228 columns of these files.
const SPREADSHEET_OPENED = { timeout: 20_000 }
// Publishing uploads the file and updates its resource before moving on (to the last step,
// or to the dataset page which then loads): on a busy CPU it takes over 5 s
const PUBLISHED = { timeout: 20_000 }

// Column counts are measured against the fixture file, not assumed.
// The names are the real ones: udata validates a resource's schema against its own
// catalog (udata/core/dataset/models.py), so a made-up name fails publication with a 400.
const SCHEMAS = {
  // Every one of the file's 228 columns belongs to it
  durabilite: {
    name: 'etalab/indice-durabilite-lave-linge',
    file: 'schema-durabilite-lave-linge.json',
    title: 'Indice de durabilité - Lave-linge',
  },
  // Shares 190 columns with the file, 38 remain unknown: the schema of the report
  reparabilite: {
    name: 'etalab/schema-indice-reparabilite',
    file: 'schema-reparabilite.json',
    title: 'Indice de réparabilité',
  },
  // Nothing in common at all
  irve: {
    name: 'etalab/schema-irve-statique',
    file: 'schema-irve-statique.json',
    title: 'IRVE statique',
  },
}

type SchemaKey = keyof typeof SCHEMAS

const FILE_COLUMNS = 228
const UNKNOWN_FOR_REPARABILITE = 38

const VALID_REPORT = { report: { valid: true, errors: [], stats: { errors: 0, warnings: 0, rows_processed: 1 } } }

function reportWithErrors(count: number) {
  return {
    report: {
      valid: false,
      stats: { errors: count, warnings: 0, rows_processed: 1 },
      errors: Array.from({ length: count }, (_, index) => ({
        title: 'Valeur incorrecte',
        message: `La valeur de la colonne ${index + 1} est incorrecte`,
        type: 'constraint-error',
        rowNumber: 2,
        fieldName: 'note_id',
      })),
    },
  }
}

/**
 * Stubs every service the wizard talks to. The returned object lets a test change the
 * validation report between two steps, which is how the "wrong schema, then the right
 * one" scenario expresses that the file now validates.
 */
async function stubPublicationApis(page: Page) {
  const state = { validation: VALID_REPORT as unknown }

  await page.route(/\/api\/1\/datasets\/schemas\//, route => route.fulfill({
    json: Object.entries(SCHEMAS).map(([key, schema]) => ({
      name: schema.name,
      title: schema.title,
      description: `Schéma de test ${schema.title}`,
      schema_type: 'tableschema',
      schema_url: `${SCHEMA_HOST}/${key}/schema.json`,
      // `latest` is always accepted by udata, so the stub needs no real version number
      versions: [{ version_name: 'latest', schema_url: `${SCHEMA_HOST}/${key}/schema.json` }],
      labels: [],
      examples: [],
      homepage: '',
      contact: '',
      external_doc: null,
      external_tool: null,
      consolidation_dataset_id: null,
      datapackage_name: null,
      datapackage_title: null,
      datapackage_description: null,
    })),
  }))

  await page.route(new RegExp(`${SCHEMA_HOST}/`), (route) => {
    const key = new URL(route.request().url()).pathname.split('/')[1] as SchemaKey
    return route.fulfill({ body: readFileSync(fixture(SCHEMAS[key].file), 'utf8'), contentType: 'application/json' })
  })

  await page.route(/api\.validata\.etalab\.studio\/validate/, route => route.fulfill({ json: state.validation }))

  return state
}

// --- Wizard navigation

// Publishing with a schema is only offered on behalf of an organization, so each test
// gets its own rather than depending on what the test account happens to belong to
let organization: ApiOrganization

test.beforeEach(async ({ request }) => {
  organization = await createOrganization(request, `Éditeur tableur ${Date.now()}${Math.random().toString(36).slice(2, 8)}`)
})

// A test that goes through to publication creates a real dataset, which has to go too
const createdDatasets: Array<string> = []

test.afterEach(async ({ request }) => {
  await deleteDatasets(request, createdDatasets)
  await deleteOrganizations(request, [organization.id])
})

function collectCreatedDatasets(page: Page) {
  page.on('response', async (response) => {
    if (response.request().method() !== 'POST') return
    if (new URL(response.url()).pathname !== '/api/1/datasets/' || !response.ok()) return

    createdDatasets.push((await response.json()).id)
  })
}

async function selectSchema(page: Page, schema: SchemaKey) {
  await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill(SCHEMAS[schema].title)
  await page.getByRole('option', { name: SCHEMAS[schema].title }).click()
}

async function selectProducer(page: Page) {
  await page.getByTestId('producer-select').click()
  await page.getByRole('option', { name: organization.name, exact: true }).click()
}

async function startWizard(page: Page, schema: SchemaKey) {
  await gotoHydrated(page, '/admin/datasets/structured?step=1')
  await selectProducer(page)
  await selectSchema(page, schema)
  await page.getByRole('button', { name: 'Suivant' }).click()
}

// Up to the last "Publier" of a file added to an existing dataset, validated against its schema
async function openValidatedSheetOnExistingDataset(page: Page, dataset: ApiDataset, { addWith = 'click' }: { addWith?: 'click' | 'enter' } = {}) {
  await gotoHydrated(page, '/admin/datasets/structured?step=1')
  await fillValidatedSheetOnExistingDataset(page, dataset, { addWith })
}

// The same from the first step already on screen
async function fillValidatedSheetOnExistingDataset(page: Page, dataset: ApiDataset, { addWith = 'click' }: { addWith?: 'click' | 'enter' } = {}) {
  await selectProducer(page)
  await page.getByText('Ajouter à un jeu de données existant').click()
  const link = page.getByLabel('Lien vers le jeu de données')
  await link.fill(`/datasets/${dataset.id}`)
  if (addWith === 'enter') {
    await link.press('Enter')
  }
  else {
    await page.getByRole('button', { name: 'Ajouter le jeu de données' }).click()
  }
  await expect(page.getByText(dataset.title)).toBeVisible()
  await selectSchema(page, 'durabilite')
  await page.getByRole('button', { name: 'Suivant' }).click()

  await page.locator('input[type="file"]').setInputFiles(fixture('lave-linge-virgule.csv'))
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
}

// Holds the dataset page while it loads, so the wizard can be watched in between
async function holdDatasetPage(page: Page, dataset: ApiDataset) {
  const { release } = await holdRequests(page, new RegExp(`/api/[12]/datasets/${dataset.slug}/`), 'GET')
  return release
}

function countUploads(page: Page, dataset: ApiDataset) {
  let uploads = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === `/api/1/datasets/${dataset.id}/upload/`) uploads++
  })
  return () => uploads
}

// Publishes the open sheet, up to the dataset page starting to load
async function publishToExistingDataset(page: Page, dataset: ApiDataset) {
  const leaving = page.waitForRequest(request => request.method() === 'GET' && request.url().includes(`/datasets/${dataset.slug}/`))
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await leaving
}

async function uploadAndOpenSpreadsheet(page: Page, fileName: string) {
  await page.locator('input[type="file"]').setInputFiles(fixture(fileName))
  await page.getByRole('button', { name: 'Suivant' }).click()
}

test.describe('choix du schéma', () => {
  test('les résultats de recherche restent visibles après une sélection', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill('test')
    await expect(page.getByRole('option')).toHaveCount(3)

    await page.getByRole('option', { name: SCHEMAS.durabilite.title }).click()

    // Selecting one used to hide the others, leaving "3 résultats trouvés" above an
    // empty list and no way to change one's mind without clearing the search
    await expect(page.getByRole('option')).toHaveCount(3)
    await expect(page.getByRole('option', { name: SCHEMAS.durabilite.title })).toHaveAttribute('aria-selected', 'true')
  })

  test('on peut passer directement d’un schéma à un autre', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill('test')
    await page.getByRole('option', { name: SCHEMAS.durabilite.title }).click()
    await page.getByRole('option', { name: SCHEMAS.irve.title }).click()

    await expect(page.getByRole('option', { name: SCHEMAS.irve.title })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('option', { name: SCHEMAS.durabilite.title })).toHaveAttribute('aria-selected', 'false')
  })

  test('sélectionner un schéma n’affiche jamais l’erreur « vous devez sélectionner un schéma »', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill('test')
    await page.getByRole('option', { name: SCHEMAS.durabilite.title }).click()

    // Leaving the search field used to validate the empty selection before the click
    // was handled, flashing the error and hiding it again
    await expect(page.getByText('Vous devez sélectionner un schéma')).toHaveCount(0)
  })

  test('la recherche ignore les accents et les séparateurs', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    const search = page.getByRole('searchbox', { name: 'Rechercher un schéma' })

    // « Lave-linge » is written with a hyphen, people type a space
    await search.fill('lave linge')
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: SCHEMAS.durabilite.title })).toBeVisible()

    // « réparabilité » carries accents, people rarely type them
    await search.fill('reparabilite')
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: SCHEMAS.reparabilite.title })).toBeVisible()
  })

  test('la recherche accepte un identifiant technique collé', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    // The identifier as it appears in the catalog, which the title alone never matched
    await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill(SCHEMAS.durabilite.name)

    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: SCHEMAS.durabilite.title })).toBeVisible()
  })

  test('une recherche sans rapport ne renvoie rien', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill('zzzz')

    await expect(page.getByRole('option')).toHaveCount(0)
    await expect(page.getByText('Aucun schéma ne correspond à votre recherche.')).toBeVisible()
  })

  test('la liste des schémas se parcourt au clavier', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')

    await page.getByRole('searchbox', { name: 'Rechercher un schéma' }).fill('test')
    const listbox = page.getByRole('listbox')
    const options = page.getByRole('option')

    await listbox.focus()
    await expect(listbox).not.toHaveAttribute('aria-activedescendant', /./)

    await page.keyboard.press('ArrowDown')
    const firstId = await options.first().getAttribute('id')
    await expect(listbox).toHaveAttribute('aria-activedescendant', firstId!)

    await page.keyboard.press('ArrowDown')
    const secondId = await options.nth(1).getAttribute('id')
    await expect(listbox).toHaveAttribute('aria-activedescendant', secondId!)

    await page.keyboard.press('Enter')
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('Escape')
    await expect(listbox).not.toHaveAttribute('aria-activedescendant', /./)
  })

  test('le choix du mode de publication est exclusif', async ({ page }) => {
    await stubPublicationApis(page)
    await gotoHydrated(page, '/admin/datasets/structured?step=1')
    await selectProducer(page)

    const nouveau = page.getByRole('radio', { name: 'Créer un nouveau jeu de données' })
    const existant = page.getByRole('radio', { name: 'Ajouter à un jeu de données existant' })

    await expect(nouveau).toBeChecked()
    // The DSFR label covers its input, so clicking it is what a user actually does
    await page.getByText('Ajouter à un jeu de données existant').click()
    await expect(nouveau).not.toBeChecked()
    await expect(existant).toBeChecked()
  })
})

test.describe('chargement du schéma', () => {
  // The failing fetch is logged by `computedAsync`'s default error handler
  test.use({ allowedConsoleMessages: ['Failed to load resource', 'schema.test.local'] })

  test('un schéma injoignable est signalé comme tel', async ({ page }) => {
    await stubPublicationApis(page)
    // Only the schema definition fails; the catalog still answers so the wizard runs
    await page.route(new RegExp(`${SCHEMA_HOST}/`), route => route.fulfill({ status: 500 }))

    await startWizard(page, 'durabilite')
    await page.getByRole('group', { name: 'Saisir vos données' }).getByRole('button', { name: `Utiliser l'outil tableur` }).click()

    await expect(page.getByText(`Le schéma sélectionné n'a pas pu être chargé.`)).toBeVisible()
    // The banner that used to show during loading claimed no schema had been selected
    await expect(page.getByText(`Aucun schéma n'a été sélectionné`)).toHaveCount(0)
  })
})

test.describe('import de fichiers', () => {
  test('un CSV séparé par des virgules ouvre le tableur avec ses valeurs', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')

    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeEnabled()
    await expect(page.getByText('8690842902635-FR001088_05WVDO-2026-07-31', { exact: true })).toBeVisible()
    await expect(page.getByText('8690842902635', { exact: true })).toBeVisible()
  })

  test('un CSV séparé par des points-virgules est lu comme tel', async ({ page }) => {
    await stubPublicationApis(page)

    // The file as the manufacturer's tool exports it
    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-point-virgule.csv')

    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByText('8690842902635', { exact: true })).toBeVisible()
    // A missed delimiter would leave one column holding the whole line
    await expect(page.getByText('colonnes de votre fichier sont inconnues')).toHaveCount(0)
  })

  test('un CSV séparé par des tabulations est lu comme tel', async ({ page }) => {
    await stubPublicationApis(page)

    // The delimiter guess used to be thrown off by the trailing newline and fell back
    // to the comma, which splits the values that hold one
    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-tabulation.csv')

    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByText('8690842902635', { exact: true })).toBeVisible()
    await expect(page.getByText('colonnes de votre fichier sont inconnues')).toHaveCount(0)
  })

  test('un CSV en Windows-1252 garde ses accents', async ({ page }) => {
    await stubPublicationApis(page)

    // The encoding spreadsheet tools export French data in, which is not UTF-8:
    // read with the UTF-8 default, every accent turns into a �
    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-point-virgule-latin1.csv')

    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByText('Générateurs de chaleurs').first()).toBeVisible()
    await expect(page.getByText('�')).toHaveCount(0)
  })

  test('un CSV UTF-8 dont un caractère multi-octets chevauche 64 Ko garde ses accents', async ({ page }) => {
    await stubPublicationApis(page)

    // The é of the 17th row starts at byte 65535: a multibyte character at that
    // spot must not change how the file is decoded
    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-utf8-64ko.csv')

    // 17 rows on 228 columns is a lot of cells for the table to build: on a busy CPU,
    // Firefox takes up to 25 s
    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible({ timeout: 40_000 })
    await expect(page.getByText('Générateurs').first()).toBeVisible()
    await expect(page.getByText('Ã©')).toHaveCount(0)
    await expect(page.getByText('�')).toHaveCount(0)
  })

  test('un XLSX garde ses identifiants longs et ses dates', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge.xlsx')

    // The General format renders this 13 digit identifier as 8.69084E+12
    await expect(page.getByText('8690842902635', { exact: true })).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByText('2026-07-31', { exact: true })).toBeVisible()
  })

  test('un ODS garde ses identifiants longs et ses dates', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge.ods')

    await expect(page.getByText('8690842902635', { exact: true })).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByText('2026-07-31', { exact: true })).toBeVisible()
  })
})

test.describe('fichier illisible', () => {
  // The component logs the underlying parsing error on purpose
  test.use({ allowedConsoleMessages: ['Erreur lors du chargement du fichier'] })

  test('un fichier illisible est signalé au lieu de produire un tableau incohérent', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    // An image renamed to .xlsx, the shape of the mistake a user actually makes.
    // A plain text file would not do: it is read as a CSV, which is a fair fallback.
    await page.locator('input[type="file"]').setInputFiles({
      name: 'donnees.xlsx',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13]),
    })
    await page.getByRole('button', { name: 'Suivant' }).click()

    await expect(page.getByText('Ce fichier n’a pas pu être lu.')).toBeVisible(SPREADSHEET_OPENED)
  })
})

test.describe('fichier qui ne correspond pas au schéma', () => {
  test('aucune colonne commune : le tableur s’ouvre vide et le schéma reste changeable', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'irve')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')

    await expect(page.getByText(
      `${FILE_COLUMNS} colonnes de votre fichier sur ${FILE_COLUMNS} sont inconnues du schéma « ${SCHEMAS.irve.title} »`,
    )).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByRole('button', { name: 'Changer de schéma' })).toBeVisible()

    // The table is shown like in any other case, only its rows are dropped: keeping
    // them would add as many blank lines as the file had
    await expect(page.getByRole('button', { name: 'Ajouter une ligne' })).toBeVisible()
    await expect(page.getByText('8690842902635-FR001088_05WVDO-2026-07-31')).toHaveCount(0)
  })

  test('colonnes partiellement inconnues : le compte est donné et le schéma reste changeable', async ({ page }) => {
    const apis = await stubPublicationApis(page)
    apis.validation = reportWithErrors(1)

    // The exact situation of the report: 190 of the 228 columns exist in both schemas,
    // so the file looks close enough to be loaded but 38 columns are silently dropped
    await startWizard(page, 'reparabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')

    await expect(page.getByText(
      `${UNKNOWN_FOR_REPARABILITE} colonnes de votre fichier sur ${FILE_COLUMNS} sont inconnues du schéma « ${SCHEMAS.reparabilite.title} »`,
    )).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByRole('button', { name: 'Changer de schéma' })).toBeVisible()
  })

  test('changer de schéma depuis le tableur puis revenir supprime les erreurs', async ({ page }) => {
    const apis = await stubPublicationApis(page)
    apis.validation = reportWithErrors(3)

    await startWizard(page, 'reparabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')
    await expect(page.getByText('3 erreurs sur 1 ligne à corriger pour pouvoir continuer.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled()

    // Back to the first step through the banner's own action
    await page.getByRole('button', { name: 'Changer de schéma' }).click()
    await expect(page).toHaveURL(/step=1/)

    await selectSchema(page, 'durabilite')
    await page.getByRole('button', { name: 'Suivant' }).click()

    // The file uploaded earlier is still part of the wizard, so the upload area is gone
    // and "Suivant" reopens the spreadsheet with it, now against the right schema
    apis.validation = VALID_REPORT
    await expect(page.locator('input[type="file"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Suivant' }).click()

    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByText('à corriger pour pouvoir continuer')).toHaveCount(0)
    await expect(page.getByText('colonnes de votre fichier sont inconnues')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeEnabled()
  })
})

test.describe('validation', () => {
  test('les erreurs bloquent la suite et le rapport se déplie dans le bandeau', async ({ page }) => {
    const apis = await stubPublicationApis(page)
    apis.validation = reportWithErrors(2)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')

    await expect(page.getByText('2 erreurs sur 1 ligne à corriger pour pouvoir continuer.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled()

    // The detail is collapsed until the banner's title is used as a toggle
    await expect(page.getByText('La valeur de la colonne 1 est incorrecte')).toHaveCount(0)
    await page.getByRole('button', { name: /erreurs sur 1 ligne/ }).click()
    await expect(page.getByText('La valeur de la colonne 1 est incorrecte')).toBeVisible()
    await expect(page.getByText('La valeur de la colonne 2 est incorrecte')).toBeVisible()
  })

  test('une erreur unique sur une ligne unique accorde les deux comptes au singulier', async ({ page }) => {
    const apis = await stubPublicationApis(page)
    apis.validation = reportWithErrors(1)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')

    await expect(page.getByText('1 erreur sur 1 ligne à corriger pour pouvoir continuer.')).toBeVisible(SPREADSHEET_OPENED)
  })

  test('revalider sans erreur referme le rapport laissé ouvert', async ({ page }) => {
    const apis = await stubPublicationApis(page)
    apis.validation = reportWithErrors(2)

    // A schema with unknown columns keeps the banner up once the errors are gone, which is
    // what leaves the report on screen with nothing to show and no way to collapse it
    await startWizard(page, 'reparabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')

    await page.getByRole('button', { name: /erreurs sur 1 ligne/ }).click(SPREADSHEET_OPENED)
    await expect(page.getByText('La valeur de la colonne 1 est incorrecte')).toBeVisible()

    apis.validation = VALID_REPORT
    await page.getByRole('button', { name: 'Valider les données' }).click()

    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Erreur' })).toHaveCount(0)
  })

  test('la saisie manuelle explique pourquoi « Suivant » est grisé', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    await page.getByRole('group', { name: 'Saisir vos données' }).getByRole('button', { name: `Utiliser l'outil tableur` }).click()

    await expect(page.getByText('Validez vos données pour pouvoir continuer.')).toBeVisible(SPREADSHEET_OPENED)
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled()
  })
})

test.describe('navigation', () => {
  test('« Retour » depuis le tableur ramène au chargement des données', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')
    await page.getByRole('button', { name: 'Retour' }).click()

    await expect(page).toHaveURL(/step=2/)
    await expect(page.getByRole('group', { name: 'Saisir vos données' }).getByRole('button', { name: `Utiliser l'outil tableur` })).toBeVisible()
  })

  test('l’étape finale reste affichée après la création, et publie le brouillon tel qu’il est en base', async ({ page, request }) => {
    const apis = await stubPublicationApis(page)
    apis.validation = VALID_REPORT
    collectCreatedDatasets(page)

    await startWizard(page, 'durabilite')
    await uploadAndOpenSpreadsheet(page, 'lave-linge-virgule.csv')
    await expect(page.getByText('Vos données sont conformes au schéma.')).toBeVisible(SPREADSHEET_OPENED)
    await page.getByRole('button', { name: 'Suivant' }).click()

    // The title and the description are prefilled from the schema, only the frequency
    // is left to choose
    await expect(page).toHaveURL(/step=3/)
    await page.getByTestId('searchable-select-fr-quence-de-mise-jour').click()
    await page.getByRole('option', { name: 'Inconnu' }).click()
    await page.getByRole('button', { name: 'Suivant' }).click()

    // Publishing empties the wizard form on purpose. That must not send the user back
    // to the first step, which would make the last screen unreachable and wipe the
    // dataset just created.
    await expect(page).toHaveURL(/step=4/, PUBLISHED)
    await expect(page.getByRole('button', { name: 'Publier le jeu de données' })).toBeVisible()

    // Another tab, or another member of the organization, edits the draft meanwhile
    const url = `${API_BASE}/api/1/datasets/${createdDatasets[0]}/`
    const edited = await request.put(url, { data: { description: 'Une description corrigée ailleurs' } })
    expect(edited.ok()).toBe(true)

    await page.getByRole('button', { name: 'Publier le jeu de données' }).click()
    await expect(page).toHaveURL(/\/datasets\/(?!structured)/, PUBLISHED)
    const published = await (await request.get(url)).json()
    expect(published.private).toBe(false)
    expect(published.description).toBe('Une description corrigée ailleurs')
    expect(published.resources).toHaveLength(1)
  })

  test('l’ajout à un jeu de données existant aboutit sur sa page', async ({ page, request }) => {
    await stubPublicationApis(page)
    const dataset = await createDataset(request, `Jeu existant ${Date.now()}`, 'Reçoit un fichier chaque année', { organization: organization.id })
    createdDatasets.push(dataset.id)

    await openValidatedSheetOnExistingDataset(page, dataset)
    await page.getByRole('button', { name: 'Publier', exact: true }).click()

    // Publishing empties the wizard form while leaving for the dataset page: the
    // step guard must not catch that emptied form and pull the user back to step 1
    await expect(page).toHaveURL(new RegExp(`/datasets/${dataset.slug}/?$`), PUBLISHED)
    await expect(page.getByRole('heading', { name: dataset.title })).toBeVisible(PUBLISHED)

    const published = (await (await request.get(`${API_BASE}/api/1/datasets/${dataset.id}/`)).json()) as Dataset
    expect(published.resources.map(resource => resource.schema?.name)).toEqual([SCHEMAS.durabilite.name])

    // Client-side, as a reload would drop the wizard state anyway
    await page.evaluate(() => window.useNuxtApp!().$router.push('/admin/datasets/structured?step=1'))
    await expect(page.getByRole('heading', { name: /Associez un schéma/ })).toBeVisible()
    await expect(page.getByLabel('Lien vers le jeu de données')).toBeHidden()
    await expect(page.getByText(dataset.title)).toBeHidden()
  })

  test('le wizard reste intact pendant le chargement du jeu de données existant', async ({ page, request }) => {
    await stubPublicationApis(page)
    const dataset = await createDataset(request, `Jeu existant ${Date.now()}`, 'Reçoit un fichier chaque année', { organization: organization.id })
    createdDatasets.push(dataset.id)

    await openValidatedSheetOnExistingDataset(page, dataset, { addWith: 'enter' })
    const release = await holdDatasetPage(page, dataset)
    const uploads = countUploads(page, dataset)
    await publishToExistingDataset(page, dataset)

    // Emptied on leaving, the form would redraw this step without its schema and in "new"
    // mode ("Suivant" instead of "Publier"). Once published this step is no longer valid
    // either: a step guard reacting to it, not only to arriving, would pull the user back
    // to the first step.
    await expect(page.getByText('Schéma utilisé :')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Publier', exact: true })).toBeVisible()

    // Still on screen, the button must not send the file a second time
    await page.getByRole('button', { name: 'Publier', exact: true }).click()
    await expect(page.getByText('Schéma utilisé :')).toBeVisible()

    release()
    await expect(page).toHaveURL(new RegExp(`/datasets/${dataset.slug}/?$`), PUBLISHED)
    await expect(page.getByRole('heading', { name: dataset.title })).toBeVisible(PUBLISHED)

    expect(uploads()).toBe(1)
    const published = (await (await request.get(`${API_BASE}/api/1/datasets/${dataset.id}/`)).json()) as Dataset
    expect(published.resources).toHaveLength(1)
  })

  // The file is already on the dataset: going back into the wizard must not offer to send
  // it a second time, nor show a step emptied under the user's eyes
  test('revenir dans le wizard pendant le chargement du jeu de données existant le recommence', async ({ page, request }) => {
    await stubPublicationApis(page)
    const dataset = await createDataset(request, `Jeu existant ${Date.now()}`, 'Reçoit un fichier chaque année', { organization: organization.id })
    createdDatasets.push(dataset.id)

    await openValidatedSheetOnExistingDataset(page, dataset)
    const release = await holdDatasetPage(page, dataset)
    const uploads = countUploads(page, dataset)
    await publishToExistingDataset(page, dataset)

    await page.getByRole('button', { name: 'Retour', exact: true }).click()

    await expect(page).toHaveURL(/step=1/)
    await expect(page.getByRole('heading', { name: /Associez un schéma/ })).toBeVisible()
    await expect(page.getByText(dataset.title)).toBeHidden()

    // The dataset page loading in the background must not take over the restarted wizard
    release()
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveURL(/step=1/)

    // Started over for real: the same file can be published again
    await fillValidatedSheetOnExistingDataset(page, dataset)
    await page.getByRole('button', { name: 'Publier', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/datasets/${dataset.slug}/?$`), PUBLISHED)
    expect(uploads()).toBe(2)
  })

  test('le retour du navigateur pendant le chargement du jeu de données existant recommence le wizard', async ({ page, request }) => {
    await stubPublicationApis(page)
    const dataset = await createDataset(request, `Jeu existant ${Date.now()}`, 'Reçoit un fichier chaque année', { organization: organization.id })
    createdDatasets.push(dataset.id)

    await openValidatedSheetOnExistingDataset(page, dataset)
    const release = await holdDatasetPage(page, dataset)
    const uploads = countUploads(page, dataset)
    await publishToExistingDataset(page, dataset)

    // Same address as the page still on screen, so the wizard is shown again as it was
    await page.goBack()

    await expect(page).toHaveURL(/step=1/)
    await expect(page.getByRole('heading', { name: /Associez un schéma/ })).toBeVisible()
    await expect(page.getByText(dataset.title)).toBeHidden()
    release()
    expect(uploads()).toBe(1)
  })

  test('recharger une étape avancée renvoie au début plutôt qu’à un écran amputé', async ({ page }) => {
    await stubPublicationApis(page)

    await startWizard(page, 'durabilite')
    await expect(page).toHaveURL(/step=2/)

    // The wizard state only lives in memory, so a reload has nothing to show
    await page.reload()

    await expect(page).toHaveURL(/step=1/)
    await expect(page.getByRole('searchbox', { name: 'Rechercher un schéma' })).toBeVisible()
  })
})
