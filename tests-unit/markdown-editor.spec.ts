// @vitest-environment happy-dom
import { defaultValueCtx, Editor, editorViewCtx, serializerCtx } from '@milkdown/core'
import { commonmark } from '@milkdown/preset-commonmark'
import { gfm } from '@milkdown/preset-gfm'
import { expect, it } from 'vitest'
import { configureMarkdown } from '~/components/MarkdownEditor/Milkdown/configureMarkdown'

it('preserves indented paragraphs when saving a description in Milkdown', async () => {
  const editor = await Editor.make()
    .config(configureMarkdown)
    .config((ctx) => {
      ctx.set(defaultValueCtx, '    Une description')
    })
    .use(commonmark)
    .use(gfm)
    .create()

  try {
    const saved = editor.action(ctx => ctx.get(serializerCtx)(ctx.get(editorViewCtx).state.doc))
    expect(saved.trim()).toBe('Une description')
  }
  finally {
    await editor.destroy()
  }
})
