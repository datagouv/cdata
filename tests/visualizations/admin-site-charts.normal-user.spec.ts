import { test, expect } from '../base'

// The empty state is tested as a normal user: the list endpoint
// returns soft-deleted visualizations to admins, so once one has been created and
// deleted, an admin can never see the empty state.
test('shows the empty state when the site has no visualization', async ({ page }) => {
  await page.goto('/admin/site/visualizations')
  await page.waitForLoadState('networkidle')

  await expect(page.getByText(`Il n'y a pas encore de visualisation sur le site`)).toBeVisible()
})
