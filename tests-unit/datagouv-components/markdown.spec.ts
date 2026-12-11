// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { formatMarkdown, removeMarkdownAsync, removeMarkdownSync, replaceMarkdownImagesWithAlt, type FormatMarkdownOptions } from '~/datagouv-components/src/functions/markdown'

// Targeted property assertions, no full HTML snapshots: snapshots would break
// on every remark/rehype upgrade without telling us anything.
function render(md: string, options: Partial<FormatMarkdownOptions> = {}) {
  const container = document.createElement('div')
  container.innerHTML = formatMarkdown(md, { minDepth: 3, noHeadings: false, ...options })
  return container
}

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

  it('replaces headings with divs that look like headings when noHeadings is set', () => {
    const content = render('# Title', { minDepth: 1, noHeadings: true })
    expect(content.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull()
    const heading = content.querySelector('div')!
    expect(heading.textContent).toBe('Title')
    expect(heading.dataset.headingLevel).toBe('h1')
    // No link to a heading that is not one.
    expect(content.querySelector('[data-heading]')).toBeNull()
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

  it('preserves GFM column alignment in the header and body', () => {
    const content = render('| a | b |\n| - | -: |\n| 1 | 2 |\n| 3 | 4 |')
    const cells = [...content.querySelectorAll('td')]
    expect(cells.map(cell => cell.textContent)).toEqual(['1', '2', '3', '4'])
    expect(content.querySelector('th:last-child')!.getAttribute('align')).toBe('right')
    expect(cells[1].getAttribute('align')).toBe('right')
    expect(cells[3].getAttribute('align')).toBe('right')
  })

  // The sanitizer prefixes ids with `user-content-`: links inside the content must follow.
  it('points links to a heading of the content at its prefixed id', () => {
    const content = render('## Méthodologie\n\nVoir [la méthode](#méthodologie) et [ailleurs](#absent).')
    expect(content.querySelector('h3')!.id).toBe('user-content-méthodologie')
    const [method, elsewhere] = content.querySelectorAll('p a')
    expect(method!.getAttribute('href')).toBe('#user-content-méthodologie')
    // A link to an id the content does not have is left alone (it may target the page).
    expect(elsewhere!.getAttribute('href')).toBe('#absent')
  })

  // A resource description sits on the page of its dataset, which may have the same headings.
  it('prefixes the ids of a content with its idPrefix, links included', () => {
    const content = render('## Méthodologie\n\nVoir [la méthode](#méthodologie) et la note[^1].\n\n[^1]: La note.', { idPrefix: 'r1' })
    expect(content.querySelector('h3')!.id).toBe('user-content-r1-méthodologie')
    expect(content.querySelector('p a')!.getAttribute('href')).toBe('#user-content-r1-méthodologie')
    const call = content.querySelector<HTMLAnchorElement>('[data-footnote-ref]')!
    expect(content.querySelector(`[id="${call.getAttribute('href')!.slice(1)}"]`)).not.toBeNull()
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

  it('links footnotes whose label is not ASCII', () => {
    const content = render('Texte[^réf].\n\n[^réf]: La note.')
    const call = content.querySelector('[data-footnote-ref]')!
    const note = content.querySelector(`[id="${call.getAttribute('href')!.slice(1)}"]`)
    expect(note?.textContent).toContain('La note.')
    const back = note!.querySelector('[data-footnote-backref]')!
    expect(content.querySelector(`[id="${back.getAttribute('href')!.slice(1)}"]`)).toBe(call)
  })

  it('takes translated labels', () => {
    const content = render('## Title\n\nText[^1].\n\n```\n' + 'line\n'.repeat(21) + '```\n\n[^1]: The note.', {
      labels: {
        footnotes: 'Footnotes',
        footnoteBack: index => `Back to reference ${index + 1}`,
        code: 'Snippet',
        expandCode: lines => `Show ${lines} lines`,
        collapseCode: 'Collapse',
        headingLink: title => `Link to ${title}`,
      },
    })
    expect(content.querySelector('#user-content-footnote-label')!.textContent).toBe('Footnotes')
    expect(content.querySelector('[data-footnote-backref]')!.getAttribute('aria-label')).toBe('Back to reference 1')
    expect(content.querySelector('[data-code-block]')!.textContent).toContain('Snippet')
    expect(content.querySelector('[data-code-toggle]')!.textContent).toContain('Show 21 lines')
    expect(content.querySelector('[data-code-toggle]')!.textContent).toContain('Collapse')
    expect(content.querySelector('[data-heading] > a')!.getAttribute('aria-label')).toBe('Link to Title')
  })

  it('keeps syntax highlighting of code that declares its language, and no other class', () => {
    const content = render('```python\nimport pandas as pd\n```')
    expect(content.querySelector('code')!.classList).toContain('language-python')
    const keyword = content.querySelector('.hljs-keyword')!
    expect(keyword.textContent).toBe('import')

    const injected = formatMarkdown('<span class="fixed inset-0 hljs-x">texte</span> <p class="hidden">texte</p>')
    expect(injected).not.toContain('fixed')
    expect(injected).not.toContain('inset-0')
    expect(injected).not.toContain('hidden')
  })

  it('gives code blocks a header with their language and a slot for Copy', () => {
    const content = render('```json\n{}\n```\n\n```\nGET /api/1/\n```')
    const [json, plain] = [...content.querySelectorAll('[data-code-block]')]
    expect(json.querySelector('[data-copy]')).not.toBeNull()
    expect(json.textContent).toContain('json')
    expect(json.querySelector('pre > code.language-json')).not.toBeNull()
    expect(plain.textContent).toContain('Code')
    expect(plain.querySelector('pre > code[class*="language-"]')).toBeNull()
    expect(content.querySelector('[data-code-toggle]')).toBeNull()
    expect(json.hasAttribute('data-collapsed')).toBe(false)
  })

  it('keeps indented text as text, only fenced code is code', () => {
    const content = render('Texte\n\n    Une ligne indentée par erreur\n    et une autre\n\n```\nGET /api/1/\n```')
    expect(content.querySelectorAll('pre')).toHaveLength(1)
    expect(content.querySelector('pre')!.textContent).toContain('GET /api/1/')
    expect([...content.querySelectorAll('p')].map(p => p.textContent)).toContain('Une ligne indentée par erreur\net une autre')
  })

  it('collapses code blocks longer than 20 lines, with a button to show them all', () => {
    const content = render('```\n' + 'line\n'.repeat(21) + '```')
    const block = content.querySelector('[data-code-block]')!
    expect(block.hasAttribute('data-collapsed')).toBe(true)
    const toggle = block.querySelector('[data-code-toggle]')!
    expect(toggle.getAttribute('type')).toBe('button')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(toggle.textContent).toContain('Afficher les 21 lignes')
    // Collapsed by CSS only: the whole code stays in the page.
    expect(block.querySelector('code')!.textContent!.trim().split('\n')).toHaveLength(21)

    expect(render('```\n' + 'line\n'.repeat(20) + '```').querySelector('[data-code-toggle]')).toBeNull()
  })

  it('puts a link next to each heading, and none on the footnotes title', () => {
    const content = render('## Méthodologie\n\nTexte[^1].\n\n[^1]: La note.')
    const wrapper = content.querySelector('[data-heading]')!
    expect(wrapper.firstElementChild!.tagName).toBe('H3')
    const anchor = wrapper.querySelector('a')!
    expect(anchor.getAttribute('href')).toBe('#user-content-méthodologie')
    expect(anchor.getAttribute('aria-label')).toBe('Lien vers la section « Méthodologie »')
    // Next to the heading, not inside it: the heading's name stays its text.
    expect(wrapper.querySelector('h3')!.textContent).toBe('Méthodologie')
    expect(content.querySelectorAll('[data-heading]')).toHaveLength(1)
  })

  it('turns an image alone in its paragraph with a title into a figure, the title as caption', () => {
    const content = render('![Un vélo](/bike.svg "Comptages <b>vélo</b>")\n\nUne icône ![i](/i.svg "Info") dans le texte.')
    const figure = content.querySelector('figure')!
    expect(figure.querySelector('img')!.getAttribute('alt')).toBe('Un vélo')
    expect(figure.querySelector('img')!.hasAttribute('title')).toBe(false)
    // Text, never HTML.
    expect(figure.querySelector('figcaption')!.textContent).toBe('Comptages <b>vélo</b>')
    expect(figure.querySelector('b')).toBeNull()
    expect(content.querySelectorAll('figure')).toHaveLength(1)
    expect(content.querySelector('p img')!.getAttribute('title')).toBe('Info')
  })
})

describe('removeMarkdown', () => {
  it('keeps indented paragraphs in plain text excerpts', async () => {
    const text = '    Une description'
    expect(removeMarkdownSync(text).trim()).toBe('Une description')
    expect((await removeMarkdownAsync(text)).trim()).toBe('Une description')
  })

  it('strips the markup and keeps the text', () => {
    expect(removeMarkdownSync('**bold** and [a link](https://example.com)').trim()).toEqual('bold and a link')
  })
})

describe('replaceMarkdownImagesWithAlt', () => {
  it('replaces an inline image with its alt text and keeps the rest of the Markdown as written', () => {
    expect(replaceMarkdownImagesWithAlt('- Voir **le** ![le graphe](https://evil.example/?d=secret) ici')).toBe('- Voir **le** le graphe ici')
  })

  it('keeps the link around an image, its content becoming the alt text', () => {
    expect(replaceMarkdownImagesWithAlt('[![logo](https://evil.example/l.png)](https://example.com)')).toBe('[logo](https://example.com)')
  })

  it('replaces a reference image with its alt text, leaving its definition', () => {
    expect(replaceMarkdownImagesWithAlt('Voir ![le graphe][g] et ![g]\n\n[g]: https://evil.example/?d=secret')).toBe('Voir le graphe et g\n\n[g]: https://evil.example/?d=secret')
  })

  it('leaves the image syntax of code untouched', () => {
    const md = 'Écrivez `![alt](url)` ou :\n\n```md\n![alt](https://example.com/a.png)\n```'
    expect(replaceMarkdownImagesWithAlt(md)).toBe(md)
  })

  it('escapes an alt text that would become an image or HTML once pasted', () => {
    const copied = replaceMarkdownImagesWithAlt('![\\!\\[x\\](https://evil.example/?d=1) \\<img src="https://evil.example/?d=2">](https://example.com/a.png)')
    expect(copied).toBe('!\\[x\\](https://evil.example/?d=1) \\<img src="https://evil.example/?d=2">')
    expect(formatMarkdown(copied)).not.toContain('<img')
  })

  it('keeps the table intact when the alt text of an image in a cell has a pipe', () => {
    const copied = replaceMarkdownImagesWithAlt('| a | b |\n| - | - |\n| ![x\\|y](https://e/p) | z |')
    expect(copied).toBe('| a | b |\n| - | - |\n| x\\|y | z |')
    expect(formatMarkdown(copied)).toContain('<td>x|y</td>')
  })

  it('replaces an inline HTML image with its alt text, read as Markdown', () => {
    expect(replaceMarkdownImagesWithAlt('Voir <img src="https://evil.example/x" alt="[le] graphe"> ici')).toBe('Voir \\[le\\] graphe ici')
  })

  it('replaces an image in an HTML block with its alt text, read as HTML, and keeps the rest of the block', () => {
    const md = 'Avant\n\n<div>\n<img src="https://evil.example/x" alt="a &lt;b&gt; &amp; c">\n<b>gras</b><br>\n</div>'
    expect(replaceMarkdownImagesWithAlt(md)).toBe('Avant\n\n<div>\na &lt;b> &amp; c\n<b>gras</b><br>\n</div>')
  })

  it('replaces the image of a footnote written before the text that cites it', () => {
    expect(replaceMarkdownImagesWithAlt('[^1]: ![b](https://e/b)\n\nVoir ![a](https://e/a)[^1]')).toBe('[^1]: b\n\nVoir a[^1]')
  })
})
