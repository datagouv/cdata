import { test, expect } from '../base'

const DATASERVICE_SLUG = 'explore-api-v2-30'

test('page loads with correct title', async ({ page }) => {
  await page.goto(`/dataservices/${DATASERVICE_SLUG}`)

  await expect(page).toHaveTitle('API - Explore API v2 | data.gouv.fr')

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('sidebar displays correct metadata values', async ({ page }) => {
  await page.goto(`/dataservices/${DATASERVICE_SLUG}`)

  // Producer + contact (no section title)
  await expect(page.getByText('Producteur')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Caisse des Dépôts' }).first()).toBeVisible()

  // Access panel, as a list term like the other rows
  await expect(page.locator('aside').getByText('Accès', { exact: true })).toBeVisible()

  // Technical block
  await expect(page.getByText(`URL de base de l'API`, { exact: true })).toBeVisible()
  const baseUrl = page.locator('aside a[href="https://opendata.caissedesdepots.fr/api/explore/v2.1/"]')
  await expect(baseUrl).toBeVisible()
  // A URL typed by the producer: not followed by search engines.
  await expect(baseUrl).toHaveAttribute('rel', 'ugc nofollow noopener')
  // Availability is not filled in for this API: the row is hidden, as any empty side metadata.
  await expect(page.getByText('Taux de disponibilité')).toHaveCount(0)
})

test('sidebar Swagger button reveals the viewer', async ({ page }) => {
  await page.goto(`/dataservices/${DATASERVICE_SLUG}`)
  await page.waitForLoadState('networkidle')

  const sidebarSwagger = page.locator('aside').getByRole('button', { name: 'Swagger' })
  await expect(sidebarSwagger).toBeVisible()

  await sidebarSwagger.click()

  await expect(page.getByTestId('swagger-viewer')).toBeVisible()
})

test('discussions tab is accessible', async ({ page }) => {
  await page.goto(`/dataservices/${DATASERVICE_SLUG}`)
  // Wait for Vue hydration before clicking NuxtLink (fix flaky test on Firefox)
  await page.waitForLoadState('networkidle')

  const discussionsTab = page.getByRole('link', { name: /Discussions/ })
  await expect(discussionsTab).toBeVisible()

  await discussionsTab.click()

  await expect(page).toHaveURL(`/dataservices/${DATASERVICE_SLUG}/discussions`)
})

test('informations tab shows the technical information', async ({ page }) => {
  await page.goto(`/dataservices/${DATASERVICE_SLUG}`)
  // Wait for Vue hydration before clicking NuxtLink (fix flaky test on Firefox)
  await page.waitForLoadState('networkidle')

  await page.locator(`a[href="/dataservices/${DATASERVICE_SLUG}/informations"]`).click()

  await expect(page).toHaveURL(`/dataservices/${DATASERVICE_SLUG}/informations`)
  await expect(page.getByRole('heading', { name: 'Informations techniques' })).toBeVisible()
  await expect(page.getByText('Identifiant', { exact: true })).toBeVisible()
})

test('reuses tab is accessible', async ({ page }) => {
  await page.goto(`/dataservices/${DATASERVICE_SLUG}`)
  // Wait for Vue hydration before clicking NuxtLink (fix flaky test on Firefox)
  await page.waitForLoadState('networkidle')

  const reusesTab = page.locator(`a[href="/dataservices/${DATASERVICE_SLUG}/reuses"]`)
  await expect(reusesTab).toBeVisible()

  await reusesTab.click()

  await expect(page).toHaveURL(`/dataservices/${DATASERVICE_SLUG}/reuses`)
})
