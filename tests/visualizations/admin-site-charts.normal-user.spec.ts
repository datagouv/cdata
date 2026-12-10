import { test, expect } from '../base'
import { gotoHydrated } from '../helpers'

// The empty state is tested as a normal user: the list endpoint
// returns soft-deleted visualizations to admins, so once one has been created and
// deleted, an admin can never see the empty state.
test('shows the empty state when the site has no visualization', async ({ page }) => {
  // Public visualizations of other specs or of the seeded database would hide it.
  await page.route(url => url.pathname === '/api/1/visualizations/', route => route.fulfill({
    json: { data: [], next_page: null, page: 1, page_size: 20, previous_page: null, total: 0 },
  }))
  // A client-side load: the server-side render would fetch the list past the route above.
  await gotoHydrated(page, '/')
  await page.evaluate(() => window.useNuxtApp!().$router.push('/admin/site/visualizations'))

  await expect(page.getByText(`Il n'y a pas encore de visualisation sur le site`)).toBeVisible()
})
