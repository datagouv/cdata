import { test, expect } from '../base'

// The language prefix of udata-front URLs (`/fr/…`) is still in links from outside: the query
// must survive its removal, a search URL leading to its results.
const redirectionCases = [
  { from: '/fr/datasets/search?q=velo', to: '/datasets/search?q=velo' },
  { from: '/en/reuses/search?tag=paris&page=2', to: '/reuses/search?tag=paris&page=2' },
  { from: '/fr/datasets/?q=velo', to: '/datasets/search?q=velo' },
  // The old home page
  { from: '/fr', to: '/' },
  // A doubled slash stays a path of the site, rather than an error on a protocol-relative URL.
  { from: '/fr//example.com', to: '/example.com' },
]

test.describe('Language prefix redirections', () => {
  redirectionCases.forEach(({ from, to }) => {
    test(`${from} → ${to}`, async ({ page }) => {
      await page.goto(from)
      await expect(page).toHaveURL(to)
    })
  })

  // Crawlers run no JS: the query has to survive the HTTP redirect itself.
  redirectionCases.forEach(({ from, to }) => {
    test(`${from} → ${to} without running any JS`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 })

      expect(response.status()).toBe(308)
      const location = new URL(response.headers()['location'], 'http://localhost')
      expect(location.pathname + location.search).toBe(to)
    })
  })
})
