import { test, expect } from '../base'
import { createPost, deletePosts, gotoHydrated } from '../helpers'

test('Markdown keeps long headings and tables inside the article on mobile', async ({ request, page }) => {
  const post = await createPost(request, {
    name: `Markdown ${Date.now()}`,
    kind: 'news',
    headline: 'Exemples de mise en forme',
    content: [
      '# ' + 'abc'.repeat(50),
      [
        '| Ville | Population | Remarques | Objet |',
        '| --- | ---: | ---: | --- |',
        '| Paris | 2 000 000 | Le téléchargement est possible depuis le catalogue de données | Coffre |',
        '| Lyon | 500 000 | | |',
      ].join('\n'),
      '1. Un\n   1. Sous',
      'Texte[^1]\n\n[^1]: Note.',
    ].join('\n\n'),
  })

  try {
    await page.setViewportSize({ width: 375, height: 800 })
    await gotoHydrated(page, `/posts/${post.slug}`)
    const article = page.locator('.datagouv-markdown').filter({ hasText: 'Population' })
    await article.locator('[data-heading]').scrollIntoViewIfNeeded()
    await expect(article.locator('[data-heading] > a')).toBeInViewport()
    await expect(article.getByRole('table')).toHaveCSS('max-width', '100%')
    await expect(article.getByRole('table')).toHaveCSS('font-size', '14px')
    const population = article.getByRole('cell', { name: '2 000 000' })
    await expect(population).toHaveCSS('text-align', 'right')
    await expect(population).toHaveCSS('font-variant-numeric', 'tabular-nums')
    await expect(population).toHaveCSS('border-bottom-width', '1px')
    await expect(article.getByRole('cell', { name: '500 000' })).toHaveCSS('border-bottom-width', '0px')
    const remark = article.getByRole('cell', { name: /Le téléchargement/ })
    await expect(remark).toHaveCSS('text-align', 'right')
    expect(await remark.evaluate(cell => cell.scrollWidth - cell.clientWidth)).toBe(0)

    // Only nested lists include their parent's number. Footnotes start again at 1.
    const marker = await article.locator('ol > li').evaluateAll(items => items.map(item => getComputedStyle(item, '::marker').content))
    expect(marker).toEqual([expect.stringContaining('counter('), expect.stringContaining('counters('), expect.stringContaining('counter(')])
  }
  finally {
    await deletePosts(request, [post.id])
  }
})
