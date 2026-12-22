import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'

// Following an in-app link from the error page must clear the error state and
// navigate normally, without crashing or leaving a blank/404 page.
// Two distinct code paths reach error.vue and must both work:
//   - /pages         -> empty slug, no API call
//   - /pages/<slug>  -> missing slug, error raised after the API call
// The second used to stay stuck on the 404 because clearing the error re-ran the
// failing fetch (see nuxt#27410). assertNoConsoleErrors also catches the
// "can't access property exposed" crash (see nuxt#22683).
const startUrls = [
  '/pages', // empty slug
  '/pages/this-page-does-not-exist-1932', // missing slug
]

test.describe('Navigating away from the error page', () => {
  test('a 401 after session expiry opens login with the original destination', async ({ page }) => {
    const destination = '/datasets/search?q=transport'
    await gotoHydrated(page, destination)
    await page.evaluate(() => {
      const error = { statusCode: 401, message: 'Unauthorized' }
      window.useNuxtApp!().payload.error = Object.assign(new Error(error.message), error, {
        fatal: true,
        unhandled: false,
        toJSON: () => error,
      })
    })
    await expect(page.getByRole('heading', { name: 'Connexion requise' })).toBeVisible()
    await page.waitForLoadState('networkidle')

    // Expire the session after the header has loaded, keeping the user in memory.
    await page.context().clearCookies()
    await page.getByRole('link', { name: 'Se connecter', exact: true }).click()
    await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('next') === destination)
    await expect(page.getByLabel('Adresse email')).toBeVisible()
  })

  startUrls.forEach((startUrl) => {
    test(`from ${startUrl} reaches the target page`, async ({ page }) => {
      await page.goto(startUrl)
      await expect(page.getByRole('heading', { level: 1, name: 'Page non trouvée' })).toBeVisible()

      await page.getByRole('link', { name: 'Page d’accueil' }).click()

      await expect(page).toHaveURL('/')
      await expect(page.getByRole('heading', { level: 1, name: 'Page non trouvée' })).toBeHidden()
      // The home page actually rendered (not a blank page).
      await expect(page.locator('h1').first()).toBeVisible()
    })
  })
})
