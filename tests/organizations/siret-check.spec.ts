import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'

// The SIRET typed in the organization form is checked on annuaire-entreprises, from the
// browser: its answers are mocked here.
const ANNUAIRE = '**/recherche-entreprises.api.gouv.fr/search**'
// A SIRET whose Luhn key is valid
const SIRET = '13002526500013'

test('a SIRET unknown to the annuaire says so', async ({ page }) => {
  await page.route(ANNUAIRE, route => route.fulfill({ json: { total_results: 0, results: [] } }))
  await gotoHydrated(page, '/admin/organizations/new?step=2')

  await page.getByLabel('Numéro SIRET').fill(SIRET)
  await page.getByLabel('Numéro SIRET').press('Tab')

  await expect(page.getByText('Aucune organisation ne correspond à ce SIRET sur annuaire-entreprises.data.gouv.fr.')).toBeVisible()
})

test.describe('when the annuaire does not answer', () => {
  test.use({ allowedConsoleMessages: ['net::ERR_FAILED', 'recherche-entreprises.api.gouv.fr'] })

  test('the SIRET is not said to be unknown', async ({ page }) => {
    let attempts = 0
    await page.route(ANNUAIRE, async (route) => {
      await route.abort()
      attempts++
    })
    await gotoHydrated(page, '/admin/organizations/new?step=2')

    await page.getByLabel('Numéro SIRET').fill(SIRET)
    await page.getByLabel('Numéro SIRET').press('Tab')
    // The fetch retries a failed GET once: the check has failed after the second attempt
    await expect.poll(() => attempts).toBe(2)

    // Control: an answer that arrives does show its banner (see the test above). Here the
    // check failed, which says nothing about the SIRET. The failure still has to reach the
    // component once the second request is aborted.
    await page.waitForTimeout(500)
    await expect(page.getByText('Aucune organisation ne correspond à ce SIRET')).toHaveCount(0)
  })
})
