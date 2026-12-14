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
import { unified, type Processor, type Transformer } from 'unified'
import type { Node } from 'unist'
import { visit } from 'unist-util-visit'
import remarkGfm from 'remark-gfm'
import strip from 'strip-markdown'

// GitHub's sanitize schema, plus the class names rehype-highlight puts on spans (`hljs-keyword`,
// `hljs-string`…), so code keeps its highlighting. Only those classes: they only change a colour.
const sanitizeSchema: SanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    span: [...(defaultSchema.attributes?.span ?? []), ['className', /^hljs-[\w-]+$/]],
  },
}

// Copied from https://github.com/potato4d/rehype-plugin-image-native-lazy-loading/blob/v1.2.0/src/index.ts
function rehypeLazyLoad(this: Processor): Transformer {
  return function transformer(htmlAST: Node): Node {
    visit(htmlAST, 'element', function visitor(el: hast.Element) {
      if (el.tagName !== 'img') {
        return
      }
      el.properties = {
        ...(el.properties || {}),
        loading: 'lazy',
      }
    })
    return htmlAST
  }
}

// Replaces images with their alt text, so rendering never fetches a URL
// chosen by the content (an image URL can carry data out of the page).
function rehypeNoImages(this: Processor): Transformer {
  return function transformer(htmlAST: Node): Node {
    visit(htmlAST as hast.Root, 'element', function visitor(el, index, parent) {
      if (el.tagName !== 'img' || !parent || index === undefined) return
      const alt = el.properties?.alt
      parent.children.splice(index, 1, { type: 'text', value: typeof alt === 'string' ? alt : '' })
      return index
    })
    return htmlAST
  }
}

// rehype-sanitize prefixes every id with `user-content-` so content cannot clobber the page's
// globals; links inside the content (footnotes, `[see](#a-heading)`) would then point to nothing.
// Ids stay as sanitized: only in-page links are pointed at the prefixed id, when it exists.
function rehypeInPageLinks(this: Processor): Transformer {
  return function transformer(htmlAST: Node): Node {
    const ids = new Set<string>()
    visit(htmlAST as hast.Root, 'element', (el) => {
      if (typeof el.properties?.id === 'string') ids.add(el.properties.id)
    })
    visit(htmlAST as hast.Root, 'element', (el) => {
      const href = el.properties?.href
      if (el.tagName !== 'a' || typeof href !== 'string' || !href.startsWith('#')) return
      let target: string
      try {
        target = `user-content-${decodeURIComponent(href.slice(1))}`
      }
      catch {
        return
      }
      if (ids.has(target)) el.properties.href = `#${target}`
    })
    return htmlAST
  }
}

function rehypeNoHeadings(this: Processor): Transformer {
  return function transformer(htmlAST: Node): Node {
    visit(htmlAST, 'element', function visitor(el: hast.Element) {
      if (el.tagName !== 'h1' && el.tagName !== 'h2' && el.tagName !== 'h3' && el.tagName !== 'h4' && el.tagName !== 'h5' && el.tagName !== 'h6') {
        return
      }

      const classes = {
        h1: 'text-3xl leading-8',
        h2: 'text-2xl leading-7',
        h3: 'text-xl leading-6',
        h4: 'text-base',
        h5: 'text-sm leading-6',
        h6: 'text-sm leading-6',
      }[el.tagName]

      el.properties = {
        ...(el.properties || {}),
        class: `font-extrabold ${classes}`,
      }
      el.tagName = 'div'
    })
    return htmlAST
  }
}

export type FormatMarkdownOptions = {
  minDepth: number
  noHeadings: boolean
  followLinks?: boolean
  generated?: boolean
  // Footnotes: the title above them and the label of each link back to the text (index from 0).
  // In French by default; MarkdownViewer passes the translated ones.
  footnoteLabel?: string
  footnoteBackLabel?: (index: number) => string
}

export function formatMarkdown(md: string, config: number | FormatMarkdownOptions = 3) {
  let minDepth: number
  let noHeadings = false
  let followLinks = false
  let generated = false
  let footnoteLabel = 'Notes'
  let footnoteBackLabel = (index: number) => `Revenir à l’appel de note ${index + 1}`
  if (typeof config === 'number') {
    minDepth = config
  }
  else {
    minDepth = config.minDepth
    noHeadings = config.noHeadings
    followLinks = config.followLinks ?? false
    generated = config.generated ?? false
    footnoteLabel = config.footnoteLabel ?? footnoteLabel
    footnoteBackLabel = config.footnoteBackLabel ?? footnoteBackLabel
  }
  const result = unified()
    .use(behead, { minDepth: minDepth > 1 ? minDepth : undefined } as Options)
    // Take Markdown as input and turn it into MD syntax tree
    .use(remarkParse, { fragment: true })
    .use(remarkBreaks)
    .use(remarkGfm)
    // Switch from MD syntax tree to HTML syntax tree (remark -> rehype)
    .use(remarkRehype, {
    // Necessary for support HTML embeds (see next plugin)
      allowDangerousHtml: true,
      // Ids get their prefix from rehype-sanitize only, once (see rehypeInPageLinks).
      clobberPrefix: '',
      // Footnotes: a visible title at the level of the content's headings.
      footnoteLabel,
      footnoteLabelTagName: `h${Math.min(Math.max(minDepth, 2), 6)}`,
      footnoteLabelProperties: {},
      footnoteBackLabel,
    })
    // Support HTML embedded inside markdown
    .use(rehypeRaw)
    // Improve code highlighting
    .use(rehypeHighlight)
    .use(rehypeSlug)
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeInPageLinks)
    .use(generated ? [rehypeNoImages] : [])
    // Markdown mostly comes from users: links leaving the site must not pass on its search
    // ranking, or they become worth spamming for. `followLinks` is for content written by the team.
    // Generated content also opens its links aside: it sits next to unsaved work.
    .use(rehypeExternalLinks, {
      rel: followLinks ? [] : ['ugc', 'nofollow', 'noopener', ...(generated ? ['noreferrer'] : [])],
      target: generated ? '_blank' : undefined,
      protocols: ['http', 'https', 'mailto'],
    })
    // Serialize syntax tree to HTML
    .use(rehypeStringify)
    .use(noHeadings ? [rehypeLazyLoad, rehypeNoHeadings] : [rehypeLazyLoad])
    // And finally, process the input
    .processSync(md)

  return String(result)
}

export async function removeMarkdownAsync(text: string) {
  const file = await unified()
    // Take Markdown as input and turn it into MD syntax tree
    .use(remarkParse, { fragment: true })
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
    .use(remarkGfm)
    .use(strip)
    .use(remarkStringify)
    .processSync(text)
  return String(file)
}

export { removeMarkdownAsync as removeMarkdown }

const prose = 'prose prose-neutral max-w-none prose-strong:text-gray-plain'
const proseSm = 'prose-p:text-sm prose-sm'
const proseTable = 'prose-table:bg-gray-some prose-table:overflow-visible prose-thead:border-b-2 prose-thead:border-black prose-tr:data-[is-header=true]:border-b-2 prose-tr:data-[is-header=true]:border-black prose-tr:even:bg-gray-lower prose-tr:border-b-0 *:prose-th:m-0 *:prose-td:m-0 prose-th:p-4 prose-td:p-4'
const proseHeading = 'prose-h2:text-2xl prose-h2:leading-7 prose-h3:text-xl prose-h3:leading-6 prose-h4:text-base prose-h5:text-sm prose-h5:leading-6 prose-headings:font-extrabold'
const proseList = 'prose-ul:list-disc'
const proseCode = 'prose-pre:font-mono prose-pre:bg-neutral-200 prose-pre:text-neutral-600'
const proseOthers = 'prose-blockquote:border-neutral-800 prose-a:no-underline prose-a:text-gray-plain prose-a:font-[number:inherit] prose-li:p-0 *:prose-li:m-0'

// Classes of the rendered Markdown stylesheet (assets/main.css), by size: `md` (16 px) for the
// main text of a page, `sm` (14 px) for secondary text. MarkdownViewer uses them; they also
// style HTML that does not go through it (HTML posts, static pages).
export const markdownContentClasses = {
  sm: 'markdown-content',
  md: 'markdown-content markdown-content-md',
} as const

// Tailwind Typography classes of the former rendering. MarkdownViewer no longer uses them; they
// are kept for code that still applies them itself (the Markdown editor, external projects).
export const markdownClasses = [prose, proseTable, proseHeading, proseList, proseCode, proseOthers].join(' ')
export const markdownSmClasses = [markdownClasses, proseSm].join(' ')
export const markdownTableEditorClasses = 'prose-table:bg-neutral-200 prose-tr:data-[is-header=true]:border-b-2 prose-tr:data-[is-header=true]:border-black prose-tr:even:bg-neutral-200 prose-tr:odd:bg-neutral-300'
