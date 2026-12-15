// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { formatMarkdown, removeMarkdownAsync, removeMarkdownSync, type FormatMarkdownOptions } from '~/datagouv-components/src/functions/markdown'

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
    expect(heading.classList).toContain('font-bold')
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

  it('renders GFM tables, numbers aligned right, no line below the last row', () => {
    const content = render('| a | b |\n| - | -: |\n| 1 | 2 |\n| 3 | 4 |')
    const cells = [...content.querySelectorAll('td')]
    expect(cells.map(cell => cell.textContent)).toEqual(['1', '2', '3', '4'])
    expect(cells[1].classList).toContain('text-right')
    expect(cells[1].classList).toContain('tabular-nums')
    expect(cells[0].classList).toContain('border-b')
    expect(cells[2].classList).not.toContain('border-b')
    expect(content.querySelector('table')!.classList).toContain('text-xs')
    expect(render('| a |\n| - |\n| 1 |', { size: 'md' }).querySelector('table')!.classList).toContain('text-sm')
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
    expect(keyword.classList).toContain('text-new-primary')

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
    expect(json.querySelector('pre')!.classList).toContain('whitespace-pre')
    // Without a language: named "Code", and the text wraps.
    expect(plain.textContent).toContain('Code')
    expect(plain.querySelector('pre')!.classList).toContain('whitespace-pre-wrap')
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

  it('lets long headings shrink next to their anchor', () => {
    const content = render('# ' + 'abc'.repeat(50))
    expect(content.querySelector('[data-heading] h3')!.classList).toContain('min-w-0')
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

  // The numbers of a list reach the elements after it: only a list inside an item shows its
  // parents' numbers, or the footnotes after a list would read "1.1.".
  it('shows the parents’ numbers only for a list inside an item', () => {
    const content = render('1. Un\n   1. Sous\n\n[^1]\n\n[^1]: Note.')
    const [list, nested] = [...content.querySelectorAll('ol')]
    expect(list.className).toContain('--ol-content:counter(markdown-li)')
    expect(nested.parentElement!.tagName).toBe('LI')
    expect(nested.parentElement!.className).toContain('[&>ol]:[--ol-content:counters(markdown-li')
    expect(content.querySelector('.footnotes ol')!.className).toContain('--ol-content:counter(markdown-li)')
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
