import type { Element, Root } from 'hast'
import rehypeHighlight from 'rehype-highlight'
import rehypeStringify from 'rehype-stringify'
import { unified } from 'unified'
import { addMarkdownClasses } from './markdown'

const highlighter = unified().use(rehypeHighlight).use(rehypeStringify)

export function highlightCode(value: string, language: string) {
  // rehype-highlight expects a pre > code pair. Keep the snippet in a text node
  // so even an HTML embed is displayed verbatim, never parsed as markup.
  const code: Element = {
    type: 'element',
    tagName: 'code',
    properties: { className: [`language-${language.toLowerCase()}`] },
    children: [{ type: 'text', value }],
  }
  const tree: Root = {
    type: 'root',
    children: [{ type: 'element', tagName: 'pre', properties: {}, children: [code] }],
  }
  highlighter.runSync(tree)
  const tokens: Root = { type: 'root', children: code.children }
  addMarkdownClasses(tokens, { size: 'sm' })
  return highlighter.stringify(tokens)
}
