import { addMarkdownClasses, type MarkdownSize } from '@datagouv/components-next'
import { fromHtml } from 'hast-util-from-html'
import { toHtml } from 'hast-util-to-html'

// HTML written by the team (HTML posts) gets the classes of rendered Markdown, to look the same.
export function styleHtml(html: string, size: MarkdownSize): string {
  const tree = fromHtml(html, { fragment: true })
  addMarkdownClasses(tree, { size })
  return toHtml(tree)
}
