/*
  Tailwind classes of rendered Markdown, element by element. formatMarkdown sets them on the HTML it
  renders (see rehypeMarkdownClasses), the Markdown editor on the nodes it renders, and a static page
  on its own elements: one stylesheet for all three.

  Modelled on GitHub's Markdown stylesheet: one scale in em, so headings follow the body size, and two
  body sizes, as GitHub has for a README and for a comment:
  - md, 16/24: the main text of a page (description of a dataset, an API, a reuse, an organization, a
    user, a topic) and posts;
  - sm, 14/22: secondary text (description of a resource, assistant and support answers), the size
    and line height of metadata values.
  Colours, links and technical values follow the metadata rules (/design/metadata): black text, black
  links underlined that turn blue on hover and focus, monospace at the size of technical values.

  The DSFR styles these elements (p, h5, a, ol, table…) outside of any layer: the utilities beat it
  only because they are all important (`@import 'tailwindcss' important`).

  Text colours go through `text-markdown`, `text-markdown-muted` and `text-markdown-accent` (main.css),
  so a dark background sets them once on the container (`--markdown-color`…, see MarkdownBloc). The
  white boxes (code, tables) reset them to the defaults.
*/

export type MarkdownSize = 'sm' | 'md'

// The first and last blocks get no outer margin, whatever they are (a heading, a list, a code block).
export const markdownContainerClasses: Record<MarkdownSize, string> = {
  sm: 'text-markdown text-sm leading-5.5 wrap-break-word [contain:style] *:first:mt-0 *:last:mb-0',
  md: 'text-markdown text-base leading-6 wrap-break-word [contain:style] *:first:mt-0 *:last:mb-0',
}

// The DSFR sets the size of paragraphs, list items and quotes: they take the body's instead.
const inheritSize = 'text-[length:inherit] leading-[inherit]'

// Back to the default colours, inside a white box.
const defaultColors = '[--markdown-color:initial] [--markdown-muted-color:initial] [--markdown-accent-color:initial]'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-new-focus'
const inlineCode = 'font-mono px-[0.4em] py-[0.2em] rounded-md text-gray-title'
const technicalCode = `${inlineCode} text-[length:var(--text-technical)]`

// The box of CodeBlock (metadata), shared with the code blocks of rendered Markdown so both stay alike.
export const codeBlockClasses = {
  box: 'overflow-hidden border border-gray-default rounded-xs bg-white',
  header: 'flex items-center justify-between gap-2 min-h-8 ps-2.5 pe-0.5 border-b border-gray-default',
  language: 'overflow-hidden text-ellipsis whitespace-nowrap text-gray-secondary font-mono text-xs/4.5 uppercase',
  pre: `m-0 px-3 py-2.5 text-gray-secondary font-mono text-xs/5 ${focusRing} focus-visible:-outline-offset-2`,
}

const link = `bg-none text-markdown decoration-1 underline-offset-3 hover:text-markdown-accent active:text-markdown-accent focus-visible:text-markdown-accent ${focusRing} focus-visible:outline-offset-2`

// GitHub's ratios (2, 1.5, 1.25, 1 em), never below the body: h5 and h6 keep its size, h6 in grey.
// 24 px above a heading, 16 px below.
const headingBase = 'font-bold leading-[1.25]'
const headingSizes = {
  h1: 'text-[2em] text-markdown',
  h2: 'text-[1.5em] text-markdown',
  h3: 'text-[1.25em] text-markdown',
  h4: 'text-[1em] text-markdown',
  h5: 'text-[1em] text-markdown',
  h6: 'text-[1em] text-markdown-muted',
}
export type HeadingTag = keyof typeof headingSizes

// The ordered list numbers come from the DSFR (`ol > li::marker { content: var(--ol-content) }`), with
// `counters(li-counter)`, which also prints the counter of any list earlier in the page: under a
// breadcrumb of three links, "3.1." instead of "1.". A counter of its own, contained in the text
// (`[contain:style]` on the container), keeps "1." there. Only a list inside an item shows its
// parents' numbers ("2.1.", see `li`): a counter also reaches the elements after its list, so the
// footnotes after a list would read "1.1.". Two spaces after the number, as in the DSFR (a marker
// keeps its spaces).
const orderedCounter = `[counter-reset:markdown-li] [--ol-content:counter(markdown-li)_'.__'] *:[counter-increment:markdown-li]`
const nestedOrderedCounter = `[&>ol]:[--ol-content:counters(markdown-li,'.')_'.__']`

// Task lists: GFM renders disabled checkboxes, which browsers draw pale and small. Drawn at the size
// of the text, on its line: a grey box, Blue France with a white tick when done.
const checkedTick = 'checked:bg-[url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2024%2024%27%20fill=%27white%27%3E%3Cpath%20d=%27M10%2015.17l9.19-9.19%201.42%201.41L10%2018%203.64%2011.64l1.41-1.41z%27/%3E%3C/svg%3E)]'

export const markdownClasses = {
  // Fixed rhythm, whatever the body size: 16 px between blocks.
  p: `mt-0 mb-4 ${inheritSize}`,
  listItemParagraph: `mt-0 mb-[0.25em] ${inheritSize}`,
  heading: (tag: HeadingTag) => `mt-6 mb-4 ${headingBase} ${headingSizes[tag]}`,
  // Headings turned into divs (`noHeadings`): no level stands out, the first three a little larger.
  noHeading: (tag: HeadingTag) => `mt-6 mb-4 ${headingBase} text-markdown ${['h1', 'h2', 'h3'].includes(tag) ? 'text-[1.25em]' : 'text-[1em]'}`,
  // The link next to a heading (see rehypeHeadingAnchors) sits in a wrapper that takes its margins.
  headingWrapper: 'group/heading flex items-center gap-2 mt-6 mb-4',
  headingInWrapper: (tag: HeadingTag) => `m-0 min-w-0 ${headingBase} ${headingSizes[tag]}`,
  headingAnchor: 'inline-flex shrink-0 p-1 rounded-xs opacity-0 group-hover/heading:opacity-100 focus-visible:opacity-100',

  strong: 'font-bold text-markdown',
  // Links as in the metadata (`metadata-link`): underlined, blue on hover and focus. `bg-none` removes
  // the DSFR underline drawn as a background, which would double the real one.
  a: `${link} underline`,

  ul: 'mt-0 mb-4 pl-[2em] list-disc',
  ol: `mt-0 mb-4 pl-[2em] list-decimal ${orderedCounter}`,
  nestedUl: 'mt-[0.25em] mb-0 pl-[2em] list-disc',
  nestedOl: `mt-[0.25em] mb-0 pl-[2em] list-decimal ${orderedCounter}`,
  taskList: 'mt-0 mb-4 pl-0 list-none',
  // The DSFR draws list markers in bold and shrinks them at each nesting level: here they keep the
  // text's size and weight, as on GitHub.
  li: `${inheritSize} marker:text-[1em] marker:font-normal ${nestedOrderedCounter}`,
  // Between two items, not above the first.
  nextLi: 'mt-[0.25em]',
  checkbox: `appearance-none shrink-0 size-[1em] m-0 mr-[0.5em] align-[-0.15em] border border-new-gray-light-hover rounded-xs bg-white bg-center bg-size-[75%] bg-no-repeat checked:border-new-primary checked:bg-new-primary ${checkedTick}`,

  blockquote: `mt-0 mb-4 mx-0 px-[1em] border-l-[0.25em] border-gray-default text-markdown-muted ${inheritSize} *:last:mb-0`,
  hr: 'h-0 mt-0 mb-4 p-0 border-0 border-t border-gray-default bg-none',
  sup: 'leading-[0]',

  // Images stay in the line, as on GitHub: an icon or badges inside a sentence must not break it. An
  // image alone in its paragraph is spaced by the paragraph.
  img: 'inline max-w-full h-auto align-middle',
  // Caption taken from the image title: ![alt](url "Caption").
  figure: 'mt-0 mb-4 mx-0',
  figureImg: 'block max-w-full h-auto m-0',
  figcaption: 'mt-2 text-xs leading-5 text-markdown-muted',

  // Code in the font and at the size of the metadata's technical values.
  code: `${technicalCode} bg-gray-active`,
  codeInEditor: `${technicalCode} bg-white inset-ring inset-ring-gray-silver`,
  codeInTable: `${inlineCode} bg-gray-active text-[length:1em]`,
  // Code blocks look like CodeBlock (metadata): white box with a border, text in gray.
  pre: `font-mono mt-0 mb-4 py-2.5 px-3 overflow-x-auto border border-gray-default rounded-xs bg-white text-gray-secondary text-xs leading-5 ${focusRing} focus-visible:-outline-offset-2`,
  // Without a declared language, a block is often text put in a code block by mistake (half of them
  // on data.gouv.fr): it wraps instead of scrolling.
  preWrap: 'whitespace-pre-wrap wrap-anywhere',
  preNoWrap: 'whitespace-pre',
  preCode: 'font-mono p-0 bg-transparent text-[length:inherit]',
  // Syntax highlighting only for blocks that declare their language: black text, few colours.
  preCodeHighlighted: 'font-mono p-0 bg-transparent text-[length:inherit] text-gray-title',

  // Code block with a header (language, Copy) and, when long, a bar to show it all (see
  // rehypeCodeBlocks). The box is the wrapper; the <pre> inside has no border of its own.
  codeBlock: `group/code mt-0 mb-4 ${codeBlockClasses.box} ${defaultColors}`,
  codeBlockHeader: codeBlockClasses.header,
  codeBlockLanguage: codeBlockClasses.language,
  codeBlockCopy: 'flex shrink-0',
  codeBlockPre: `${codeBlockClasses.pre} overflow-x-auto bg-white`,
  // Long blocks show their first 15 lines, fading out. Their full text stays in the page, for search
  // and screen readers, and Copy copies it.
  codeBlockPreCollapsible: 'group-data-collapsed/code:max-h-[calc(var(--spacing)*(2.5+5*15))] group-data-collapsed/code:overflow-y-hidden group-data-collapsed/code:[mask-image:linear-gradient(to_bottom,black_calc(100%-var(--spacing)*12),transparent)]',
  codeBlockToggle: `flex items-center justify-center gap-1 w-full py-1.5 px-3 border-t border-gray-default bg-white text-gray-secondary text-xs leading-5 hover:bg-gray-some hover:text-gray-title ${focusRing} focus-visible:-outline-offset-2`,
  codeBlockToggleIcon: 'size-4 rotate-180 group-data-collapsed/code:rotate-0',
  codeBlockExpandLabel: 'hidden group-data-collapsed/code:inline',
  codeBlockCollapseLabel: 'group-data-collapsed/code:hidden',

  // Tables as in the agent's answers: a white box with a border and rounded corners, inner lines only,
  // a grey header row, no stripes, a size below the body. The box is the <table> itself (block), so it
  // needs no wrapper; it scrolls inside, never the page, its right edge fading out while columns are
  // hidden, as tables in banners.
  table: {
    sm: `block w-max max-w-full mt-0 mb-4 overflow-x-auto border border-gray-default rounded-md border-separate border-spacing-0 bg-white text-gray-title text-xs leading-4.5 animate-banner-table-fade [animation-timeline:scroll(self_inline)] ${defaultColors} ${focusRing} focus-visible:-outline-offset-2`,
    md: `block w-max max-w-full mt-0 mb-4 overflow-x-auto border border-gray-default rounded-md border-separate border-spacing-0 bg-white text-gray-title text-sm leading-5 animate-banner-table-fade [animation-timeline:scroll(self_inline)] ${defaultColors} ${focusRing} focus-visible:-outline-offset-2`,
  } satisfies Record<MarkdownSize, string>,
  cell: 'max-w-70 py-1.75 px-2.25 border-gray-default border-r last:border-r-0 align-top',
  th: 'bg-gray-some font-bold',
  cellAlign: {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right tabular-nums whitespace-nowrap',
  },
  // A line below each row but the last of the body: the box draws that one.
  cellLine: 'border-b',
  linkInTable: 'wrap-anywhere',

  // Footnotes ([^1]): set apart by a line, smaller and in grey. Their title, "Notes", looks like a
  // section title of the metadata (14/20, medium, capitals).
  footnotes: 'mt-6 pt-4 border-t border-gray-default text-markdown-muted text-[0.875em]',
  footnotesTitle: 'mt-0 mb-2 text-markdown text-sm leading-5 font-medium uppercase',
  footnotesList: `m-0 pl-[2em] list-decimal ${orderedCounter}`,
  footnoteParagraph: `m-0 ${inheritSize}`,
  footnoteBackLink: `${link} no-underline`,

  // rehype-highlight classes, one colour per role, as in Geist (vercel.com/geist/code), taken from the
  // palette of data.gouv.fr: Blue France for keywords, the illustration green and burgundy of the
  // editorial pages for strings and functions, the info blue for values. All AA on white (5.7:1 or
  // more). Status colours are kept for diffs.
  highlight: {
    'hljs-keyword': 'text-new-primary',
    'hljs-doctag': 'text-new-primary',
    'hljs-template-tag': 'text-new-primary',
    'hljs-selector-tag': 'text-new-primary',
    'hljs-string': 'text-new-green-illustration',
    'hljs-regexp': 'text-new-green-illustration',
    'hljs-type': 'text-new-green-illustration',
    'hljs-title': 'text-new-brown-illustration',
    'hljs-section': 'text-new-brown-illustration',
    'hljs-built_in': 'text-new-brown-illustration',
    'hljs-name': 'text-new-brown-illustration',
    'hljs-symbol': 'text-new-brown-illustration',
    'hljs-number': 'text-new-info',
    'hljs-literal': 'text-new-info',
    'hljs-attr': 'text-new-info',
    'hljs-attribute': 'text-new-info',
    'hljs-operator': 'text-new-info',
    'hljs-variable': 'text-new-info',
    'hljs-template-variable': 'text-new-info',
    'hljs-selector-id': 'text-new-info',
    'hljs-selector-class': 'text-new-info',
    'hljs-selector-attr': 'text-new-info',
    'hljs-selector-pseudo': 'text-new-info',
    'hljs-meta': 'text-new-info',
    'hljs-comment': 'text-gray-medium',
    'hljs-quote': 'text-gray-medium',
    'hljs-addition': 'text-new-success',
    'hljs-deletion': 'text-new-error',
    'hljs-emphasis': 'italic',
    'hljs-strong': 'font-bold',
  } as Record<string, string>,
}
