import type { APIRequestContext, Browser, Locator, Page, Request } from '@playwright/test'
import { expect, test } from '@playwright/test'
import type { MemberRole } from '@datagouv/components-next'
import type { DiscussionSubject } from '../types/discussions'
import type { NotificationRuleKey, NotificationSetting } from '../types/notifications'
import type { PageBloc } from '../types/pages'
import type { Post } from '../types/posts'

export const API_BASE = process.env.NUXT_PUBLIC_API_BASE || 'http://dev.local:7000'

/** Whether the Nuxt server itself asked the Tabular API for this resource's profile (see tests/fake-services.ts). */
export async function serverFetchedTabularProfile(request: APIRequestContext, resourceId: string): Promise<boolean> {
  const response = await request.get(`${process.env.FAKE_SERVICES_URL}/tabular-server-requests`)
  const paths = await response.json() as Array<string>
  return paths.some(path => path.endsWith(`/resources/${resourceId}/profile/`))
}

export type ApiDataset = { id: string, title: string, slug: string }
export type ApiResource = { id: string, title: string, latest: string, url: string }
export type ApiHarvestSource = { id: string, name: string, backend: string, schedule: string | null, config: Record<string, unknown> }
export type ApiOrganization = { id: string, name: string, slug: string }
export type ApiContactPoint = { id: string, name: string, email: string | null, contact_form: string | null, role: string }
export type ApiReuse = { id: string, title: string, slug: string }
export type ApiPost = { id: string, name: string, slug: string }

export async function createHarvestSource(request: APIRequestContext, name: string, backend: string, config: Record<string, unknown> = {}): Promise<ApiHarvestSource> {
  const response = await request.post(`${API_BASE}/api/1/harvest/sources/`, {
    data: {
      name,
      backend,
      url: 'https://example.com/csw',
      config,
    },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create harvest source "${name}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

export async function deleteHarvestSources(request: APIRequestContext, ids: Array<string>): Promise<void> {
  for (const id of ids.splice(0)) {
    await request.delete(`${API_BASE}/api/1/harvest/source/${id}/`)
  }
}

export async function createDataset(request: APIRequestContext, title: string, description: string, owned: { organization?: string, contactPoints?: Array<string> } = {}): Promise<ApiDataset> {
  const response = await request.post(`${API_BASE}/api/1/datasets/`, {
    data: {
      title,
      description,
      frequency: 'unknown',
      organization: owned.organization,
      contact_points: owned.contactPoints,
    },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create dataset "${title}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

export async function createRemoteResource(request: APIRequestContext, datasetId: string, title: string, options: { format?: string, extras?: Record<string, unknown> } = {}): Promise<ApiResource> {
  const { format = 'csv', extras } = options
  const response = await request.post(`${API_BASE}/api/1/datasets/${datasetId}/resources/`, {
    data: {
      title,
      type: 'main',
      filetype: 'remote',
      url: `https://example.com/${datasetId}/${encodeURIComponent(title)}.${format}`,
      format,
      ...(extras ? { extras } : {}),
    },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create resource "${title}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

export async function createDatasetWithRemoteResources(request: APIRequestContext, title: string, resourceTitles: Array<string>): Promise<{ dataset: ApiDataset, resources: Array<ApiResource> }> {
  const dataset = await createDataset(request, title, 'Dataset de test E2E')

  const resources: Array<ApiResource> = []
  for (const resourceTitle of resourceTitles) {
    resources.push(await createRemoteResource(request, dataset.id, resourceTitle))
  }

  return { dataset, resources }
}

export const FAKE_DATASET_TITLE = 'Faux jeu de données'

// The extras endpoint returns a JSON the dataset owner writes freely. Shaped like a dataset,
// it would be rendered as one if a link could steer a page's API call to it, certification
// badges and preview settings included.
export async function createDatasetWithFakeOneInExtras(request: APIRequestContext, title: string): Promise<ApiDataset> {
  const dataset = await createDataset(request, title, 'Dataset de test E2E')
  const fake = await request.put(`${API_BASE}/api/2/datasets/${dataset.id}/extras/`, {
    data: { ...dataset, slug: `${dataset.id}/extras`, title: FAKE_DATASET_TITLE },
  })
  expect(fake.ok()).toBe(true)
  return dataset
}

// Typing into a server-rendered field before Vue hydrates it is lost: hydration resets each
// input to its `v-model`. Use it before filling a form right after landing on a page.
// The network going idle does not prove hydration ended on a busy CPU: Nuxt tells it, the
// way @nuxt/test-utils waits for it.
export async function gotoHydrated(page: Page, url: string): Promise<void> {
  await page.goto(url)
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
}

// Holds the requests to `url` with `method` until `release()`, to act on the page while they
// are in flight. `held()` counts the requests held so far.
export async function holdRequests(page: Page, url: string | RegExp | ((url: URL) => boolean), method: string): Promise<{ release: () => void, held: () => number }> {
  let held = 0
  let release = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(url, async (route) => {
    if (route.request().method() === method) {
      held++
      await released
    }
    await route.continue()
  })
  return { release, held: () => held }
}

// The tab of an item of the blocs editor (`EditItem`) only reacts once the item is hovered
// or focused: focusing one of its buttons is what a keyboard user does.
function editTab(item: Locator): Locator {
  return item.locator(':scope > [data-edit-tab]')
}

export async function deleteEditItem(item: Locator): Promise<void> {
  const actions = editTab(item).getByRole('button', { name: /^Actions sur/ })
  await actions.focus()
  await actions.press('Enter')
  await item.page().getByRole('menuitem', { name: 'Supprimer' }).click()
}

// The drag handle of an item, focused so that the mouse can grab it
export async function focusedDragHandle(item: Locator): Promise<Locator> {
  const handle = editTab(item).locator('[data-drag-handle]')
  await handle.focus()
  return handle
}

// Grabs an item of the blocs editor by its handle and brings it to a point of the page, step
// by step as a user would (the editor follows the pointer, not the native drag and drop),
// without dropping it: the drop indicator can be read there.
export async function startEditItemDrag(item: Locator, x: number, y: number): Promise<void> {
  const page = item.page()
  const handle = await focusedDragHandle(item)
  const from = (await handle.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 20 })
}

// Drags an item of the blocs editor by its handle and drops it on another element, at
// `heightFraction` of its height (its middle by default).
export async function dragEditItem(item: Locator, target: Locator, heightFraction = 0.5): Promise<void> {
  const to = (await target.boundingBox())!
  await startEditItemDrag(item, to.x + to.width / 2, to.y + to.height * heightFraction)
  await item.page().mouse.up()
}

type RequestTracker = { inFlight: Set<Request>, started: number }
const requestTrackers = new WeakMap<Page, RequestTracker>()

// Registered by tests/base.ts as soon as the page exists: waitForSettled() must also wait for
// the requests already in flight when it is called.
export function trackRequests(page: Page): void {
  const tracker: RequestTracker = { inFlight: new Set(), started: 0 }
  requestTrackers.set(page, tracker)
  page.on('request', (request) => {
    // A new document drops the requests of the previous one, which may end without
    // `requestfinished` nor `requestfailed`.
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) tracker.inFlight.clear()
    tracker.inFlight.add(request)
    tracker.started++
  })
  page.on('requestfinished', request => tracker.inFlight.delete(request))
  page.on('requestfailed', request => tracker.inFlight.delete(request))
}

const SETTLED_QUIET_MS = 500
const SETTLED_TIMEOUT_MS = 30_000

// Leaving a page aborts what it is still loading, and Firefox logs each aborted module
// ("Loading failed for the module…", "error loading dynamically imported module").
// `waitForLoadState('networkidle')` does not prevent it: once the page has gone idle after its
// load, it resolves at once. Yet the page keeps loading each time it goes idle again: matomo.js,
// which @nuxt/scripts injects once Nuxt is ready, and the routes that NuxtLink prefetches for
// every link appearing on screen, also once Nuxt is ready, in an idle callback.
// Settled means: hydrated, then an idle callback has run, the fonts in use are loaded, and no
// request has started or remained in flight for SETTLED_QUIET_MS.
export async function waitForSettled(page: Page): Promise<void> {
  const tracker = requestTrackers.get(page)
  if (!tracker) throw new Error('waitForSettled() needs a page from the test of tests/base.ts, which tracks its requests')

  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
  for (;;) {
    const started = tracker.started
    await page.evaluate(() => new Promise(resolve => requestIdleCallback(() => resolve(null))))
    await page.evaluate(() => document.fonts.ready.then(() => null))
    await expect.poll(() => [...tracker.inFlight].map(request => request.url()), { message: 'requests still in flight', timeout: SETTLED_TIMEOUT_MS }).toEqual([])
    await page.waitForTimeout(SETTLED_QUIET_MS)
    if (tracker.started === started && tracker.inFlight.size === 0) return
  }
}

// Use it on a page the test leaves right away.
export async function gotoSettled(page: Page, url: string): Promise<void> {
  await page.goto(url)
  await waitForSettled(page)
}

// Opens a dataset page and checks it stays on the new explorer once settled
export async function openNewExplorer(page: Page, url: string): Promise<void> {
  await gotoSettled(page, url)
  await expect(page.getByRole('complementary', { name: 'Ressources' })).toBeVisible({ timeout: 30000 })
  await expect(page.getByRole('button', { name: 'Utiliser la nouvelle navigation' })).toHaveCount(0)
}

// Open a dataset page as a visitor who opted out of the new explorer (the cookie as the
// app writes it), and wait for the legacy list to replace the server-rendered new one.
export async function gotoLegacyExplorer(page: Page, url: string): Promise<void> {
  await page.context().addCookies([{
    name: 'new_explorer',
    value: encodeURIComponent(JSON.stringify('0')),
    url: test.info().project.use.baseURL!,
  }])
  await page.goto(url)
  await expect(page.getByRole('button', { name: 'Utiliser la nouvelle navigation' })).toBeVisible({ timeout: 30000 })
}

/** Lets the page read and write the clipboard, or skips the test where it cannot. */
export async function allowClipboard(page: Page): Promise<void> {
  // navigator.clipboard only exists in secure contexts: CI runs on localhost
  // (secure), but local runs on http://dev.local are not
  test.skip(!await page.evaluate(() => window.isSecureContext), 'navigator.clipboard requires a secure context')
  // Firefox reads the clipboard without permission and rejects granting one.
  if (page.context().browser()?.browserType().name() === 'chromium') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  }
}

export async function deleteDatasets(request: APIRequestContext, ids: Array<string>): Promise<void> {
  for (const id of ids.splice(0)) {
    await request.delete(`${API_BASE}/api/1/datasets/${id}/`)
  }
}

// `url` has to differ between reuses: udata hashes it into a unique `urlhash`.
export async function createReuse(request: APIRequestContext, title: string, url: string, linked: { datasets?: Array<string> } = {}): Promise<ApiReuse> {
  const response = await request.post(`${API_BASE}/api/1/reuses/`, {
    data: {
      title,
      url,
      description: 'Réutilisation créée par les tests end to end',
      type: 'application',
      topic: 'transport_and_mobility',
      datasets: linked.datasets,
    },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create reuse "${title}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

export async function createPost(request: APIRequestContext, data: {
  name: string
  organization?: string
  kind: Post['kind']
  slug?: string
  headline?: string
  content?: string
  body_type?: Post['body_type']
  blocs?: Array<PageBloc>
  parent?: string
  sidemenu?: boolean
}): Promise<ApiPost> {
  const response = await request.post(`${API_BASE}/api/1/posts/`, { data })
  if (!response.ok()) {
    throw new Error(`Failed to create post "${data.name}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

// Deleted from the last created: the API refuses to delete a page that still has sub-pages.
export async function deletePosts(request: APIRequestContext, ids: Array<string>): Promise<void> {
  for (const id of ids.splice(0).reverse()) {
    await request.delete(`${API_BASE}/api/1/posts/${id}/`)
  }
}

export async function createDiscussion(request: APIRequestContext, subject: DiscussionSubject, title: string): Promise<{ id: string }> {
  const response = await request.post(`${API_BASE}/api/1/discussions/`, {
    data: {
      subject,
      title,
      // The comment must not repeat the title: tests locate discussions by title text
      comment: 'Premier message de la discussion.',
    },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create discussion "${title}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

// Every rule of the account in one page, the automatic follows included.
export async function listSettings(request: APIRequestContext): Promise<Array<NotificationSetting>> {
  const response = await request.get(`${API_BASE}/api/1/notifications/settings/?page_size=1000`)
  return (await response.json()).data
}

// `null` withdraws the rule.
export async function setRule(request: APIRequestContext, key: NotificationRuleKey, enabled: boolean | null): Promise<void> {
  const response = await request.put(`${API_BASE}/api/1/notifications/settings/`, { data: { ...key, enabled } })
  if (!response.ok()) {
    throw new Error(`Failed to set the rule ${JSON.stringify(key)}: ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
}

// Opens the bell, which can miss its first click right after the page loads or after
// signing in. Its header is there whether or not there are notifications.
export async function openNotifications(page: Page): Promise<void> {
  await expect(async () => {
    await page.getByTitle(/Voir les notifications/).click()
    await expect(page.getByTitle('Gérer mes notifications')).toBeVisible({ timeout: 2000 })
  }).toPass()
}

// Some calls made as another account than the page's, for the fixtures it owns.
export async function withAccount<T>(browser: Browser, storageState: string, run: (request: APIRequestContext) => Promise<T>): Promise<T> {
  const context = await browser.newContext({ storageState })
  try {
    return await run(context.request)
  }
  finally {
    await context.close()
  }
}

// The account of `member` joins an organization the way the site makes it: invited by an
// administrator, then accepting. The invitation accepted is the one just made, whatever
// else is pending.
export async function joinOrganization(admin: APIRequestContext, member: APIRequestContext, organizationId: string, role: MemberRole): Promise<void> {
  const me = await (await member.get(`${API_BASE}/api/1/me/`)).json()
  const invited = await admin.post(`${API_BASE}/api/1/organizations/${organizationId}/member/`, { data: { user: me.id, role } })
  if (!invited.ok()) {
    throw new Error(`Failed to invite into ${organizationId}: ${invited.status()} ${(await invited.text()).slice(0, 300)}`)
  }
  const { id } = await invited.json()
  const accepted = await member.post(`${API_BASE}/api/1/me/org_invitations/${id}/accept/`)
  if (!accepted.ok()) {
    throw new Error(`Failed to accept the invitation ${id}: ${accepted.status()} ${(await accepted.text()).slice(0, 300)}`)
  }
}

export async function deleteReuses(request: APIRequestContext, ids: Array<string>): Promise<void> {
  for (const id of ids.splice(0)) {
    await request.delete(`${API_BASE}/api/1/reuses/${id}/`)
  }
}

export async function createOrganization(request: APIRequestContext, name: string): Promise<ApiOrganization> {
  const response = await request.post(`${API_BASE}/api/1/organizations/`, {
    data: { name, description: 'Organisation créée par les tests end to end' },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create organization "${name}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

export async function createContactPoint(request: APIRequestContext, organizationId: string, contactPoint: { name: string, email: string, role: string }): Promise<ApiContactPoint> {
  const response = await request.post(`${API_BASE}/api/1/contacts/`, {
    data: { ...contactPoint, organization: organizationId },
  })
  if (!response.ok()) {
    throw new Error(`Failed to create contact point "${contactPoint.name}": ${response.status()} ${(await response.text()).slice(0, 300)}`)
  }
  return await response.json()
}

// Contact points created through the UI have no id to collect, so they are cleaned up
// from their organization rather than from a list built by the test.
export async function deleteContactPointsOf(request: APIRequestContext, organizationIds: Array<string>): Promise<void> {
  for (const organizationId of organizationIds) {
    const response = await request.get(`${API_BASE}/api/1/organizations/${organizationId}/contacts/`)
    if (!response.ok()) continue

    const { data } = await response.json() as { data: Array<ApiContactPoint> }
    for (const contactPoint of data) {
      await request.delete(`${API_BASE}/api/1/contacts/${contactPoint.id}/`)
    }
  }
}

export async function deleteOrganizations(request: APIRequestContext, ids: Array<string>): Promise<void> {
  for (const id of ids.splice(0)) {
    await request.delete(`${API_BASE}/api/1/organizations/${id}/`)
  }
}

// When clicking "Suivant" we execute the validation of the frequency input
// because we blur outside the select. This validation create a warning (because
// "Inconnu" is not recommanded), and the warning make the "Suivant" button
// move a little bit down so the click is miss. We want to fix this one day!
// (it also happens in a regular browser with a human, so it's really not ideal)
export const clickOutside = async (page: Page) => {
  await page.mouse.click(1, 1)
}
