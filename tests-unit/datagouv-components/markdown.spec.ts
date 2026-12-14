import { describe, expect, it } from 'vitest'
import { formatMarkdown, removeMarkdownSync } from '~/datagouv-components/src/functions/markdown'

// Targeted property assertions, no full HTML snapshots: snapshots would break
// on every remark/rehype upgrade without telling us anything.
describe('formatMarkdown', () => {
  it('sanitizes embedded HTML (XSS)', () => {
    const html = formatMarkdown('Hello <script>alert(1)</script><img src=x onerror="alert(1)">')
    expect(html).toContain('Hello')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
  })

  it('normalizes the smallest heading of the document to minDepth (default 3)', () => {
    expect(formatMarkdown('# Title')).toContain('<h3')
    expect(formatMarkdown('# Title', 2)).toContain('<h2')

    // behead shifts the whole document so its smallest heading lands on
    // minDepth — it is not a fixed per-level offset
    const html = formatMarkdown('# Title\n\n## Subtitle', 2)
    expect(html).toContain('<h2')
    expect(html).toContain('<h3')
    expect(formatMarkdown('## Alone', 2)).toContain('<h2')
  })

  it('keeps h1 when minDepth is 1', () => {
    expect(formatMarkdown('# Title', 1)).toContain('<h1')
  })

  it('replaces headings with styled divs when noHeadings is set', () => {
    const html = formatMarkdown('# Title', { minDepth: 1, noHeadings: true })
    expect(html).not.toMatch(/<h[1-6]/)
    expect(html).toContain('<div')
    expect(html).toContain('font-extrabold')
    expect(html).toContain('Title')
  })

  it('replaces images with their alt text in generated content', () => {
    const html = formatMarkdown('Voir ![le graphe](https://evil.example/?d=secret) et <img src="https://evil.example/x" alt="brut">', { minDepth: 3, noHeadings: false, generated: true })
    expect(html).not.toContain('<img')
    expect(html).not.toContain('evil.example')
    expect(html).toContain('le graphe')
    expect(html).toContain('brut')
  })

  // An assistant reply sits next to an unsaved chart: its links must not replace the page.
  it('opens the external links of untrusted generated content in a new tab, without referrer', () => {
    const html = formatMarkdown('[source](https://example.com/data)', { minDepth: 3, noHeadings: false, generated: true })
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="ugc nofollow noopener noreferrer"')
    expect(formatMarkdown('[source](https://example.com/data)')).not.toContain('target=')
  })

  it('adds lazy loading to images', () => {
    const html = formatMarkdown('![alt](https://example.com/image.png)')
    expect(html).toContain('loading="lazy"')
  })

  it('marks absolute links as user-generated and not followed', () => {
    const rel = 'rel="ugc nofollow noopener"'

    expect(formatMarkdown('[spam](https://example.com)')).toContain(rel)
    expect(formatMarkdown('https://example.com')).toContain(rel)
    expect(formatMarkdown('[spam](//example.com)')).toContain(rel)
    expect(formatMarkdown('<a href="https://example.com" rel="follow">spam</a>')).toContain(rel)
    expect(formatMarkdown('[mail](mailto:contact@example.com)')).toContain(rel)
    expect(formatMarkdown('[dataset](https://www.data.gouv.fr/datasets/foo)')).toContain(rel)

    expect(formatMarkdown('[dataset](/datasets/foo)')).not.toContain('rel=')
    expect(formatMarkdown('[section](#foo)')).not.toContain('rel=')
  })

  it('lets links be followed in content written by the team', () => {
    expect(formatMarkdown('[partner](https://example.com)', { minDepth: 3, noHeadings: false, followLinks: true })).not.toContain('rel=')
  })

  it('renders GFM tables', () => {
    const html = formatMarkdown('| a | b |\n| - | - |\n| 1 | 2 |')
    expect(html).toContain('<table>')
    expect(html).toContain('<td>1</td>')
  })

  // The sanitizer prefixes ids with `user-content-`: links inside the content must follow.
  it('points links to a heading of the content at its prefixed id', () => {
    const html = formatMarkdown('## Méthodologie\n\nVoir [la méthode](#méthodologie) et [ailleurs](#absent).')
    expect(html).toContain('id="user-content-méthodologie"')
    expect(html).toContain('href="#user-content-méthodologie"')
    // A link to an id the content does not have is left alone (it may target the page).
    expect(html).toContain('href="#absent"')
  })

  it('links footnote calls and notes both ways, with a visible title', () => {
    const html = formatMarkdown('Texte[^1].\n\n[^1]: La note.')
    expect(html).toContain('href="#user-content-fn-1"')
    expect(html).toContain('id="user-content-fn-1"')
    expect(html).toContain('href="#user-content-fnref-1"')
    expect(html).toContain('id="user-content-fnref-1"')
    expect(html).not.toContain('user-content-user-content')
    expect(html).toMatch(/<h3[^>]*id="user-content-footnote-label"[^>]*>Notes<\/h3>/)
    expect(html).toContain('aria-label="Revenir à l’appel de note 1"')
    expect(html).not.toContain('sr-only')
  })

  it('takes translated footnote labels', () => {
    const html = formatMarkdown('Text[^1].\n\n[^1]: The note.', {
      minDepth: 3,
      noHeadings: false,
      footnoteLabel: 'Footnotes',
      footnoteBackLabel: index => `Back to reference ${index + 1}`,
    })
    expect(html).toContain('>Footnotes</h3>')
    expect(html).toContain('aria-label="Back to reference 1"')
  })

  it('keeps syntax highlighting of code that declares its language, and no other class', () => {
    const html = formatMarkdown('```python\nimport pandas as pd\n```')
    expect(html).toContain('class="language-python"')
    expect(html).toContain('<span class="hljs-keyword">import</span>')

    const injected = formatMarkdown('<span class="fixed inset-0 hljs-x">texte</span>')
    expect(injected).not.toContain('fixed')
    expect(injected).not.toContain('inset-0')
  })
})

describe('removeMarkdownSync', () => {
  it('strips the markup and keeps the text', () => {
    expect(removeMarkdownSync('**bold** and [a link](https://example.com)').trim()).toEqual('bold and a link')
  })
})
