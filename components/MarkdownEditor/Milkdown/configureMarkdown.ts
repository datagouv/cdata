import { remarkNoIndentedCode } from '@datagouv/components-next'
import { remarkPluginsCtx } from '@milkdown/core'
import type { Ctx } from '@milkdown/ctx'

export function configureMarkdown(ctx: Ctx) {
  ctx.update(remarkPluginsCtx, plugins => [...plugins, { plugin: remarkNoIndentedCode, options: {} }])
}
