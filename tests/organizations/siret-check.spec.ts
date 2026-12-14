import type { Page, Route } from '@playwright/test'
import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'

// The SIRET typed in the organization form is checked on annuaire-entreprises, from the
// browser: its answers are mocked here.
const ANNUAIRE = '**/recherche-entreprises.api.gouv.fr/search**'
// SIRETs whose Luhn key is valid, of no organization of the test data: one that exists adds
// its own warning to the field
const SIRET = '99999999900009'
const OTHER_SIRET = '99999999900017'

function found(name: string) {
  return { json: { total_results: 1, results: [{ nom_complet: name, siren: '130025265', complements: { collectivite_territoriale: null, est_service_public: true, est_association: false } }] } }
}

function siretAsked(route: Route) {
  return new URL(route.request().url()).searchParams.get('q')
}

async function typeSiret(page: Page, siret: string) {
  await page.getByLabel('Numéro SIRET').fill(siret)
  await page.getByLabel('Numéro SIRET').press('Tab')
}

test('a SIRET known to the annuaire names its organization', async ({ page }) => {
  await page.route(ANNUAIRE, route => route.fulfill(found('DIRECTION INTERMINISTERIELLE DU NUMERIQUE')))
  await gotoHydrated(page, '/admin/organizations/new?step=2')

  await typeSiret(page, SIRET)

  await expect(page.getByRole('status')
    .filter({ hasText: `Le SIRET n°${SIRET} correspond à DIRECTION INTERMINISTERIELLE DU NUMERIQUE (Service public).` }))
    .toBeVisible()
})

test('a SIRET typed with spaces is named as it was checked', async ({ page }) => {
  await page.route(ANNUAIRE, route => route.fulfill(found('DIRECTION INTERMINISTERIELLE DU NUMERIQUE')))
  await gotoHydrated(page, '/admin/organizations/new?step=2')

  await typeSiret(page, '999 999 999 00009')

  await expect(page.getByRole('status')
    .filter({ hasText: `Le SIRET n°${SIRET} correspond à DIRECTION INTERMINISTERIELLE DU NUMERIQUE (Service public).` }))
    .toBeVisible()
})

test('a SIRET unknown to the annuaire says so', async ({ page }) => {
  await page.route(ANNUAIRE, route => route.fulfill({ json: { total_results: 0, results: [] } }))
  await gotoHydrated(page, '/admin/organizations/new?step=2')

  await typeSiret(page, SIRET)

  await expect(page.getByText('Aucune organisation ne correspond à ce SIRET sur annuaire-entreprises.data.gouv.fr.')).toBeVisible()
})

test('an answer of the annuaire without results says nothing about the SIRET', async ({ page }) => {
  let answered = false
  await page.route(ANNUAIRE, async (route) => {
    // A proxy in front of the annuaire serving its error page with a 200
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>Service indisponible</body></html>' })
    answered = true
  })
  await gotoHydrated(page, '/admin/organizations/new?step=2')

  await typeSiret(page, SIRET)
  await expect.poll(() => answered).toBe(true)

  // Nothing on the page tells when the answer reached the component; an error thrown while
  // reading it would fail the test through the console
  await page.waitForTimeout(500)
  await expect(page.getByText('Aucune organisation ne correspond à ce SIRET')).toHaveCount(0)
})

test('the answer for a SIRET replaced in the meantime is not shown', async ({ page }) => {
  let releaseFirst: () => void = () => {}
  const firstReleased = new Promise<void>(resolve => releaseFirst = resolve)
  let firstAnswered = false
  await page.route(ANNUAIRE, async (route) => {
    if (siretAsked(route) === SIRET) {
      await firstReleased
      await route.fulfill(found('PREMIERE ORGANISATION'))
      firstAnswered = true
      return
    }
    await route.fulfill(found('SECONDE ORGANISATION'))
  })
  await gotoHydrated(page, '/admin/organizations/new?step=2')

  await typeSiret(page, SIRET)
  await typeSiret(page, OTHER_SIRET)
  await expect(page.getByText(`Le SIRET n°${OTHER_SIRET} correspond à SECONDE ORGANISATION`)).toBeVisible()

  // The answer for the first SIRET arrives last
  releaseFirst()
  await expect.poll(() => firstAnswered).toBe(true)
  await page.waitForTimeout(500)
  await expect(page.getByText('PREMIERE ORGANISATION')).toHaveCount(0)
  await expect(page.getByText(`Le SIRET n°${OTHER_SIRET} correspond à SECONDE ORGANISATION`)).toBeVisible()
})

test.describe('when the annuaire does not answer', () => {
  // Only the aborted requests, as Chromium and Firefox log them: an uncaught fetch error
  // would fail the test
  test.use({ allowedConsoleMessages: ['net::ERR_FAILED', 'CORS request did not succeed'] })

  test('the SIRET is not said to be unknown, nor asked again in a loop', async ({ page }) => {
    let attempts = 0
    await page.route(ANNUAIRE, async (route) => {
      await route.abort()
      attempts++
    })
    await gotoHydrated(page, '/admin/organizations/new?step=2')

    await typeSiret(page, SIRET)
    // The fetch retries a failed GET once: the check has failed after the second attempt
    await expect.poll(() => attempts).toBe(2)

    // An answer that arrives does show its banner (see the tests above). Here the check
    // failed, which says nothing about the SIRET. The failure still has to reach the component
    // once the second request is aborted: nothing on the page tells when it did.
    await page.waitForTimeout(500)
    await expect(page.getByText('Aucune organisation ne correspond à ce SIRET')).toHaveCount(0)
    expect(attempts).toBe(2)
  })
})
