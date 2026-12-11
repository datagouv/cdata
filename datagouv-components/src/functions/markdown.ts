import type hast from 'hast'
import { toString } from 'hast-util-to-string'
import behead, { type Options } from 'remark-behead'
import remarkBreaks from 'remark-breaks'
import rehypeExternalLinks from 'rehype-external-links'
import rehypeHighlight from 'rehype-highlight'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import remarkStringify from 'remark-stringify'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import { unified, type Processor } from 'unified'
import { visit } from 'unist-util-visit'
import remarkGfm from 'remark-gfm'
import strip from 'strip-markdown'

export type MarkdownSize = 'sm' | 'md'

// The prefix rehype-sanitize puts on every id, so content cannot clobber the page's globals.
const ID_PREFIX = 'user-content-'

// GitHub's sanitize schema, plus the class names rehype-highlight puts on spans (`hljs-keyword`,
// `hljs-string`…), so code keeps its highlighting. Only those classes: they only change a colour.
function sanitizeSchema(clobberPrefix: string): SanitizeSchema {
  return {
    ...defaultSchema,
    clobberPrefix,
    attributes: {
      ...defaultSchema.attributes,
      span: [...(defaultSchema.attributes?.span ?? []), ['className', /^hljs-[\w-]+$/]],
    },
  }
}

const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']

function isHeading(element: hast.Element) {
  return HEADING_TAGS.includes(element.tagName)
}

function classList(element: hast.Element): Array<string> {
  const className = element.properties.className
  if (Array.isArray(className)) return className.map(String)
  return typeof className === 'string' ? (className as string).split(/\s+/).filter(Boolean) : []
}

function decodeFragment(fragment: string) {
  try {
    return decodeURIComponent(fragment)
  }
  catch {
    return fragment
  }
}

// A Remix icon (remixicon.com), drawn in the HTML so it is there before the page is interactive.
function icon(path: string): hast.Element {
  return {
    type: 'element',
    tagName: 'svg',
    properties: { viewBox: '0 0 24 24', fill: 'currentColor', ariaHidden: 'true', className: ['size-4'] },
    children: [{ type: 'element', tagName: 'path', properties: { d: path }, children: [] }],
  }
}
const LINK_ICON = 'M17.6567 14.8284L16.2425 13.4142L17.6567 12C19.2188 10.4379 19.2188 7.90524 17.6567 6.34314C16.0946 4.78105 13.5619 4.78105 11.9998 6.34314L10.5856 7.75736L9.17139 6.34314L10.5856 4.92893C12.9287 2.58578 16.7277 2.58578 19.0709 4.92893C21.414 7.27208 21.414 11.0711 19.0709 13.4142L17.6567 14.8284ZM14.8282 17.6569L13.414 19.0711C11.0709 21.4142 7.27189 21.4142 4.92875 19.0711C2.5856 16.7279 2.5856 12.9289 4.92875 10.5858L6.34296 9.17157L7.75717 10.5858L6.34296 12C4.78086 13.5621 4.78086 16.0948 6.34296 17.6569C7.90506 19.2189 10.4377 19.2189 11.9998 17.6569L13.414 16.2426L14.8282 17.6569ZM14.8282 7.75736L16.2425 9.17157L9.17139 16.2426L7.75717 14.8284L14.8282 7.75736Z'
const ARROW_DOWN_ICON = 'M11.9999 13.1714L16.9497 8.22168L18.3639 9.63589L11.9999 15.9999L5.63599 9.63589L7.0502 8.22168L11.9999 13.1714Z'

// Accidental indentation is common in descriptions. Use the same rule in the editor
// so that saving a description doesn't turn those paragraphs into fenced code.
export function remarkNoIndentedCode(this: Processor) {
  const data = this.data()
  data.micromarkExtensions = [...(data.micromarkExtensions ?? []), { disable: { null: ['codeIndented'] } }]
}

// Copied from https://github.com/potato4d/rehype-plugin-image-native-lazy-loading/blob/v1.2.0/src/index.ts
function rehypeLazyLoad() {
  return function transformer(tree: hast.Root) {
    visit(tree, 'element', (el) => {
      if (el.tagName === 'img') el.properties.loading = 'lazy'
    })
  }
}

// Replaces images with their alt text, so rendering never fetches a URL
// chosen by the content (an image URL can carry data out of the page).
function rehypeNoImages() {
  return function transformer(tree: hast.Root) {
    visit(tree, 'element', (el, index, parent) => {
      if (el.tagName !== 'img' || !parent || index === undefined) return
      const alt = el.properties.alt
      parent.children.splice(index, 1, { type: 'text', value: typeof alt === 'string' ? alt : '' })
      return index
    })
  }
}

// rehype-sanitize prefixes every id; links inside the content (footnotes, `[see](#a-heading)`) would
// then point to nothing. They are pointed at the prefixed id, when it exists. Footnote ids keep their
// label percent-encoded (`fn-r%C3%A9f`) and heading ids do not (`méthodologie`): both forms are tried.
function rehypeInPageLinks(options: { prefix: string }) {
  return function transformer(tree: hast.Root) {
    const ids = new Set<string>()
    visit(tree, 'element', (el) => {
      if (typeof el.properties.id === 'string') ids.add(el.properties.id)
    })
    visit(tree, 'element', (el) => {
      const href = el.properties.href
      if (el.tagName !== 'a' || typeof href !== 'string' || !href.startsWith('#')) return
      const fragment = href.slice(1)
      const target = [fragment, decodeFragment(fragment)].map(id => options.prefix + id).find(id => ids.has(id))
      if (target) el.properties.href = `#${target}`
    })
  }
}

// ![alt](url "Caption"): an image alone in its paragraph becomes a figure, its title the caption.
// The alt text stays for screen readers and is not repeated.
function rehypeFigures() {
  return function transformer(tree: hast.Root) {
    visit(tree, 'element', (el) => {
      if (el.tagName !== 'p') return
      const elements = el.children.filter(child => child.type === 'element')
      const img = elements[0]
      if (elements.length !== 1 || !img || img.tagName !== 'img' || toString(el).trim()) return
      const caption = typeof img.properties.title === 'string' ? img.properties.title.trim() : ''
      if (!caption) return
      delete img.properties.title
      el.tagName = 'figure'
      el.children = [img, { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: caption }] }]
    })
  }
}

export type MarkdownLabels = {
  // Footnotes: the title above them and the label of each link back to the text (index from 0).
  footnotes: string
  footnoteBack: (index: number) => string
  // Code blocks: the name shown when the block declares no language, and the button of long blocks.
  code: string
  expandCode: (lines: number) => string
  collapseCode: string
  headingLink: (title: string) => string
}

// In French by default; MarkdownViewer passes the translated ones.
const defaultLabels: MarkdownLabels = {
  footnotes: 'Notes',
  footnoteBack: index => `Revenir à l’appel de note ${index + 1}`,
  code: 'Code',
  expandCode: lines => `Afficher les ${lines} lignes`,
  collapseCode: 'Replier le code',
  headingLink: title => `Lien vers la section « ${title} »`,
}

// Show the first 15 lines, but only collapse blocks long enough to make it worthwhile.
const COLLAPSE_AFTER_LINES = 20

// Code blocks get a header, as in CodeBlock: the language, and an empty `data-copy` slot where
// MarkdownViewer mounts its Copy button. Long blocks are collapsed (`data-collapsed`), with a button
// below them, toggled by MarkdownViewer.
function rehypeCodeBlocks(options: { labels: MarkdownLabels }) {
  return function transformer(tree: hast.Root) {
    visit(tree, 'element', (el, index, parent) => {
      if (el.tagName !== 'pre' || !parent || index === undefined) return
      const code = el.children.find(child => child.type === 'element' && child.tagName === 'code')
      // rehype-highlight keeps the language written after the backticks as a language-x class.
      const language = code?.type === 'element'
        ? classList(code).find(name => name.startsWith('language-'))?.slice('language-'.length)
        : undefined
      const lines = toString(el).replace(/\n$/, '').split('\n').length
      const collapsible = lines > COLLAPSE_AFTER_LINES

      const header: hast.Element = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code-header'] },
        children: [
          { type: 'element', tagName: 'span', properties: {}, children: [{ type: 'text', value: language ?? options.labels.code }] },
          { type: 'element', tagName: 'span', properties: { dataCopy: '' }, children: [] },
        ],
      }
      const toggle: hast.Element = {
        type: 'element',
        tagName: 'button',
        properties: { type: 'button', dataCodeToggle: '', ariaExpanded: 'false' },
        children: [
          icon(ARROW_DOWN_ICON),
          { type: 'element', tagName: 'span', properties: {}, children: [{ type: 'text', value: options.labels.expandCode(lines) }] },
          { type: 'element', tagName: 'span', properties: {}, children: [{ type: 'text', value: options.labels.collapseCode }] },
        ],
      }
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { dataCodeBlock: '', dataCollapsed: collapsible ? '' : undefined, className: ['code-block'] },
        children: collapsible ? [header, el, toggle] : [header, el],
      }
      return 'skip'
    })
  }
}

// As on GitHub: a link to each heading, shown when the heading is hovered or the link focused. It
// sits next to the heading, not inside it, so the heading's accessible name stays its text. The
// footnotes title is left alone.
function rehypeHeadingAnchors(options: { labels: MarkdownLabels }) {
  return function transformer(tree: hast.Root) {
    visit(tree, 'element', (el, index, parent) => {
      if (el.tagName === 'section' && el.properties.dataFootnotes !== undefined) return 'skip'
      if (!isHeading(el) || typeof el.properties.id !== 'string' || !parent || index === undefined) return
      const anchor: hast.Element = {
        type: 'element',
        tagName: 'a',
        properties: { href: `#${el.properties.id}`, ariaLabel: options.labels.headingLink(toString(el).trim()) },
        children: [icon(LINK_ICON)],
      }
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { dataHeading: '' },
        children: [el, anchor],
      }
      return 'skip'
    })
  }
}

function rehypeNoHeadings() {
  return (tree: hast.Root) => {
    visit(tree, 'element', (el) => {
      if (!isHeading(el)) return
      el.properties.dataHeadingLevel = el.tagName
      el.tagName = 'div'
    })
  }
}

export type FormatMarkdownOptions = {
  minDepth: number
  noHeadings: boolean
  followLinks?: boolean
  generated?: boolean
  streaming?: boolean
  // Added to the ids of the content (`user-content-<idPrefix>-methodologie`), for a content shown on a
  // page next to another one with the same headings (a resource on its dataset's page).
  idPrefix?: string
  labels?: Partial<MarkdownLabels>
}

export function formatMarkdown(md: string, config: number | FormatMarkdownOptions = 3) {
  const options: FormatMarkdownOptions = typeof config === 'number' ? { minDepth: config, noHeadings: false } : config
  const { minDepth, noHeadings, followLinks = false, generated = false } = options
  const labels = { ...defaultLabels, ...options.labels }
  const idPrefix = ID_PREFIX + (options.idPrefix ? `${options.idPrefix}-` : '')
  const result = unified()
    .use(behead, { minDepth: minDepth > 1 ? minDepth : undefined } as Options)
    // Take Markdown as input and turn it into MD syntax tree
    .use(remarkParse, { fragment: true })
    .use(remarkNoIndentedCode)
    .use(remarkBreaks)
    .use(remarkGfm)
    // Switch from MD syntax tree to HTML syntax tree (remark -> rehype)
    .use(remarkRehype, {
    // Necessary for support HTML embeds (see next plugin)
      allowDangerousHtml: true,
      // Ids get their prefix from rehype-sanitize only, once (see rehypeInPageLinks).
      clobberPrefix: '',
      // Footnotes: a visible title at the level of the content's headings.
      footnoteLabel: labels.footnotes,
      footnoteLabelTagName: `h${Math.min(Math.max(minDepth, 2), 6)}`,
      footnoteLabelProperties: {},
      footnoteBackLabel: labels.footnoteBack,
    })
    // Support HTML embedded inside markdown
    .use(rehypeRaw)
    // Improve code highlighting
    .use(rehypeHighlight)
    .use(rehypeSlug)
    .use(rehypeSanitize, sanitizeSchema(idPrefix))
    .use(rehypeInPageLinks, { prefix: idPrefix })
    .use(generated ? [rehypeNoImages] : [])
    .use(rehypeFigures)
    // The elements below are ours, added after the sanitizer.
    .use(options.streaming ? [] : [[rehypeCodeBlocks, { labels }]])
    .use(noHeadings || options.streaming ? [] : [[rehypeHeadingAnchors, { labels }]])
    .use(noHeadings ? [rehypeNoHeadings] : [])
    // Markdown mostly comes from users: links leaving the site must not pass on its search
    // ranking, or they become worth spamming for. `followLinks` is for content written by the team.
    // Generated content also opens its links aside: it sits next to unsaved work.
    .use(rehypeExternalLinks, {
      rel: followLinks ? [] : ['ugc', 'nofollow', 'noopener', ...(generated ? ['noreferrer'] : [])],
      target: generated ? '_blank' : undefined,
      protocols: ['http', 'https', 'mailto'],
    })
    .use(rehypeLazyLoad)
    // Serialize syntax tree to HTML
    .use(rehypeStringify)
    // And finally, process the input
    .processSync(md)

  return String(result)
}

// Escaped so that an alt text read as Markdown cannot become an image, HTML or a table cell once pasted.
function escapeAltText(alt: string) {
  return alt.replace(/[\\[\]<|]/g, '\\$&')
}

// Inside an HTML block the alt text is read as HTML, not as Markdown.
function escapeHtmlText(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
}

// The mdast parents of an HTML block; any other parent holds inline HTML, read with the Markdown around it.
const FLOW_PARENTS = ['root', 'blockquote', 'listItem', 'footnoteDefinition']

/**
 * The Markdown with its images, Markdown or HTML, replaced by their alt text, as `generated` content shows them:
 * pasted elsewhere, it must not fetch a URL chosen by the content either. The rest is kept as written.
 */
export function replaceMarkdownImagesWithAlt(md: string) {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw)
  const mdast = processor.parse(md)
  const htmlBlocks: Array<{ start: number, end: number }> = []
  visit(mdast, 'html', (node, _index, parent) => {
    const start = node.position?.start.offset
    const end = node.position?.end.offset
    if (start !== undefined && end !== undefined && parent && FLOW_PARENTS.includes(parent.type)) htmlBlocks.push({ start, end })
  })
  // rehype-raw parses the HTML as the display does, and positions its images in `md`.
  const replacements: Array<{ start: number, end: number, value: string }> = []
  visit(processor.runSync(mdast), 'element', (el) => {
    const start = el.position?.start.offset
    const end = el.position?.end.offset
    if (el.tagName !== 'img' || start === undefined || end === undefined) return
    const alt = typeof el.properties.alt === 'string' ? el.properties.alt : ''
    const inHtmlBlock = htmlBlocks.some(block => block.start <= start && end <= block.end)
    replacements.push({ start, end, value: inHtmlBlock ? escapeHtmlText(alt) : escapeAltText(alt) })
  })
  // Footnotes come last in the HTML, wherever they are written.
  replacements.sort((a, b) => a.start - b.start)
  return replacements.reduceRight((text, { start, end, value }) => text.slice(0, start) + value + text.slice(end), md)
}

export async function removeMarkdownAsync(text: string) {
  const file = await unified()
    // Take Markdown as input and turn it into MD syntax tree
    .use(remarkParse, { fragment: true })
    .use(remarkNoIndentedCode)
    .use(remarkGfm)
    .use(strip)
    .use(remarkStringify)
    .process(text)
  return String(file)
}

export function removeMarkdownSync(text: string) {
  const file = unified()
    // Take Markdown as input and turn it into MD syntax tree
    .use(remarkParse, { fragment: true })
    .use(remarkNoIndentedCode)
    .use(remarkGfm)
    .use(strip)
    .use(remarkStringify)
    .processSync(text)
  return String(file)
}

export { removeMarkdownAsync as removeMarkdown }
