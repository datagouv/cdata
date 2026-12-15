import type hast from 'hast'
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
import { markdownClasses, type HeadingTag, type MarkdownSize } from './markdownClasses'

export * from './markdownClasses'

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

function isHeading(element: hast.Element): element is hast.Element & { tagName: HeadingTag } {
  return HEADING_TAGS.includes(element.tagName)
}

function classList(element: hast.Element): Array<string> {
  const className = element.properties.className
  if (Array.isArray(className)) return className.map(String)
  return typeof className === 'string' ? (className as string).split(/\s+/).filter(Boolean) : []
}

function addClasses(element: hast.Element, classes: string) {
  element.properties.className = [...classList(element), ...classes.split(' ').filter(Boolean)]
}

function textOf(node: hast.Nodes): string {
  if (node.type === 'text') return node.value
  if ('children' in node) return node.children.map(textOf).join('')
  return ''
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
function icon(path: string, className: string): hast.Element {
  return {
    type: 'element',
    tagName: 'svg',
    properties: { viewBox: '0 0 24 24', fill: 'currentColor', ariaHidden: 'true', className: className.split(' ') },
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
      if (elements.length !== 1 || !img || img.tagName !== 'img' || textOf(el).trim()) return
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

// A block longer than this is collapsed to its first 15 lines (codeBlockPreCollapsible). A little more
// than the lines shown, so a block is never collapsed to hide only one or two lines.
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
      const lines = textOf(code ?? el).replace(/\n$/, '').split('\n').length
      const collapsible = lines > COLLAPSE_AFTER_LINES

      const header: hast.Element = {
        type: 'element',
        tagName: 'div',
        properties: { className: markdownClasses.codeBlockHeader.split(' ') },
        children: [
          { type: 'element', tagName: 'span', properties: { className: markdownClasses.codeBlockLanguage.split(' ') }, children: [{ type: 'text', value: language ?? options.labels.code }] },
          { type: 'element', tagName: 'span', properties: { dataCopy: '', className: markdownClasses.codeBlockCopy.split(' ') }, children: [] },
        ],
      }
      const toggle: hast.Element = {
        type: 'element',
        tagName: 'button',
        properties: { type: 'button', dataCodeToggle: '', ariaExpanded: 'false', className: markdownClasses.codeBlockToggle.split(' ') },
        children: [
          icon(ARROW_DOWN_ICON, markdownClasses.codeBlockToggleIcon),
          { type: 'element', tagName: 'span', properties: { className: markdownClasses.codeBlockExpandLabel.split(' ') }, children: [{ type: 'text', value: options.labels.expandCode(lines) }] },
          { type: 'element', tagName: 'span', properties: { className: markdownClasses.codeBlockCollapseLabel.split(' ') }, children: [{ type: 'text', value: options.labels.collapseCode }] },
        ],
      }
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { dataCodeBlock: '', dataCollapsed: collapsible ? '' : undefined, className: markdownClasses.codeBlock.split(' ') },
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
        properties: { href: `#${el.properties.id}`, ariaLabel: options.labels.headingLink(textOf(el).trim()), className: markdownClasses.headingAnchor.split(' ') },
        children: [icon(LINK_ICON, 'size-4')],
      }
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { dataHeading: '', className: markdownClasses.headingWrapper.split(' ') },
        children: [el, anchor],
      }
      return 'skip'
    })
  }
}

type StyleContext = {
  size: MarkdownSize
  noHeadings: boolean
  inFootnotes: boolean
  inTable: boolean
  // Rows of a table body: the last one has no line below.
  lastRow: boolean
}

function styleElement(el: hast.Element, parent: hast.Element | hast.Root, previous: hast.Element | undefined, context: StyleContext) {
  const parentTag = parent.type === 'element' ? parent.tagName : undefined
  let childContext = context

  if (isHeading(el)) {
    const tag = el.tagName
    if (parentTag === 'section' && context.inFootnotes) addClasses(el, markdownClasses.footnotesTitle)
    else if (context.noHeadings) addClasses(el, markdownClasses.noHeading(tag))
    else if (parent.type === 'element' && parent.properties.dataHeading !== undefined) addClasses(el, markdownClasses.headingInWrapper(tag))
    else addClasses(el, markdownClasses.heading(tag))
    if (context.noHeadings) (el as hast.Element).tagName = 'div'
  }
  else switch (el.tagName) {
    case 'p':
      if (parentTag === 'li') addClasses(el, context.inFootnotes ? markdownClasses.footnoteParagraph : markdownClasses.listItemParagraph)
      else addClasses(el, markdownClasses.p)
      break
    case 'section':
      if (el.properties.dataFootnotes !== undefined) {
        addClasses(el, markdownClasses.footnotes)
        childContext = { ...context, inFootnotes: true }
      }
      break
    case 'ul':
      if (classList(el).includes('contains-task-list')) addClasses(el, markdownClasses.taskList)
      else addClasses(el, parentTag === 'li' ? markdownClasses.nestedUl : markdownClasses.ul)
      break
    case 'ol':
      if (context.inFootnotes && parentTag === 'section') addClasses(el, markdownClasses.footnotesList)
      else addClasses(el, parentTag === 'li' ? markdownClasses.nestedOl : markdownClasses.ol)
      break
    case 'li':
      addClasses(el, markdownClasses.li)
      if (previous?.tagName === 'li') addClasses(el, markdownClasses.nextLi)
      break
    case 'input':
      if (el.properties.type === 'checkbox') addClasses(el, markdownClasses.checkbox)
      break
    case 'blockquote':
      addClasses(el, markdownClasses.blockquote)
      break
    case 'hr':
      addClasses(el, markdownClasses.hr)
      break
    case 'sup':
      addClasses(el, markdownClasses.sup)
      break
    case 'img':
      addClasses(el, parentTag === 'figure' ? markdownClasses.figureImg : markdownClasses.img)
      break
    case 'figure':
      addClasses(el, markdownClasses.figure)
      break
    case 'figcaption':
      addClasses(el, markdownClasses.figcaption)
      break
    case 'strong':
      addClasses(el, markdownClasses.strong)
      break
    case 'a':
      addClasses(el, el.properties.dataFootnoteBackref === undefined ? markdownClasses.a : markdownClasses.footnoteBackLink)
      if (context.inTable) addClasses(el, markdownClasses.linkInTable)
      break
    case 'pre': {
      const code = el.children.find(child => child.type === 'element' && child.tagName === 'code')
      const highlighted = code?.type === 'element' && classList(code).some(name => name.startsWith('language-'))
      const inCodeBlock = parent.type === 'element' && parent.properties.dataCodeBlock !== undefined
      addClasses(el, inCodeBlock ? `${markdownClasses.codeBlockPre} ${markdownClasses.codeBlockPreCollapsible}` : markdownClasses.pre)
      addClasses(el, highlighted ? markdownClasses.preNoWrap : markdownClasses.preWrap)
      break
    }
    case 'code':
      if (parentTag === 'pre') addClasses(el, classList(el).some(name => name.startsWith('language-')) ? markdownClasses.preCodeHighlighted : markdownClasses.preCode)
      else addClasses(el, context.inTable ? markdownClasses.codeInTable : markdownClasses.code)
      break
    case 'span':
      for (const name of classList(el)) {
        const highlight = markdownClasses.highlight[name]
        if (highlight) addClasses(el, highlight)
      }
      break
    case 'table':
      addClasses(el, markdownClasses.table[context.size])
      childContext = { ...context, inTable: true }
      break
    case 'th':
    case 'td': {
      const align = el.properties.align
      addClasses(el, markdownClasses.cell)
      addClasses(el, markdownClasses.cellAlign[align === 'right' || align === 'center' ? align : 'left'])
      if (el.tagName === 'th') addClasses(el, markdownClasses.th)
      if (!context.lastRow) addClasses(el, markdownClasses.cellLine)
      break
    }
  }

  styleChildren(el, childContext)
}

function styleChildren(parent: hast.Element | hast.Root, context: StyleContext) {
  const elements = (parent.children as Array<hast.RootContent>).filter((child): child is hast.Element => child.type === 'element')
  elements.forEach((el, index) => {
    const lastRow = parent.type === 'element' && parent.tagName === 'tbody' && el.tagName === 'tr' && index === elements.length - 1
    styleElement(el, parent, elements[index - 1], { ...context, lastRow: context.lastRow || lastRow })
  })
}

// Sets the Tailwind classes of markdownClasses on rendered Markdown, or on HTML written in the same
// spirit (HTML posts). `noHeadings` turns headings into divs that keep the look of a heading.
export function addMarkdownClasses(tree: hast.Root, options: { size: MarkdownSize, noHeadings?: boolean }) {
  styleChildren(tree, { size: options.size, noHeadings: options.noHeadings ?? false, inFootnotes: false, inTable: false, lastRow: false })
}

function rehypeMarkdownClasses(options: { size: MarkdownSize, noHeadings: boolean }) {
  return (tree: hast.Root) => addMarkdownClasses(tree, options)
}

export type FormatMarkdownOptions = {
  minDepth: number
  noHeadings: boolean
  followLinks?: boolean
  generated?: boolean
  streaming?: boolean
  size?: MarkdownSize
  // Added to the ids of the content (`user-content-<idPrefix>-methodologie`), for a content shown on a
  // page next to another one with the same headings (a resource on its dataset's page).
  idPrefix?: string
  labels?: Partial<MarkdownLabels>
}

export function formatMarkdown(md: string, config: number | FormatMarkdownOptions = 3) {
  const options: FormatMarkdownOptions = typeof config === 'number' ? { minDepth: config, noHeadings: false } : config
  const { minDepth, noHeadings, followLinks = false, generated = false, size = 'sm' } = options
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
    .use(rehypeMarkdownClasses, { size, noHeadings })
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
