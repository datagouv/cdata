<template>
  <div class="editor__container px-4 py-2 rounded-t shadow-input bg-gray-lower">
    <div
      class="mx-auto flex flex-wrap pb-1 gap-2 *:flex *:gap-1"
      role="menubar"
    >
      <template v-if="!raw">
        <div role="group">
          <EditorButton
            :icon="RiArrowGoBackLine"
            :title="t('Annuler')"
            @click="() => call(undoCommand.key)"
          />
          <EditorButton
            :icon="RiArrowGoForwardLine"
            :title="t('Rétablir')"
            @click="() => call(redoCommand.key)"
          />
        </div>
        <div
          role="separator"
          class="w-px bg-neutral-300 my-1"
        />
        <div role="group">
          <EditorButton
            :icon="RiBold"
            :title="t('Gras')"
            @click="() => call(toggleStrongCommand.key)"
          />
          <EditorButton
            :icon="RiItalic"
            :title="t('Italique')"
            @click="() => call(toggleEmphasisCommand.key)"
          />
          <EditorButton
            v-for="level in props.headingLevels"
            :key="level"
            :icon="headingIcons[props.minHeading + level - 2]"
            :title="headingLabels[level - 1]"
            @click="() => call(wrapInHeadingCommand.key, props.minHeading + level - 1)"
          />
        </div>
        <div
          role="separator"
          class="w-px bg-neutral-300 my-1"
        />
        <div role="group">
          <EditorButton
            :icon="RiTable2"
            :title="t('Tableau')"
            @click="() => call(insertTableCommand.key)"
          />
          <EditorButton
            :icon="RiLink"
            :title="t('Lien')"
            @click="() => call(insertLinkCommand.key)"
          />
          <ImageModalButton
            @send="(data: ImageModalForm) => call(insertImageCommand.key, data)"
          />
        </div>
        <div
          role="separator"
          class="w-px bg-neutral-300 my-1"
        />
        <div role="group">
          <EditorButton
            :icon="RiListUnordered"
            :title="t('Liste non ordonnée')"
            @click="() => call(wrapInBulletListCommand.key)"
          />
          <EditorButton
            :icon="RiListOrdered"
            :title="t('Liste ordonnée')"
            @click="() => call(wrapInOrderedListCommand.key)"
          />
          <EditorButton
            :icon="RiCodeSSlashLine"
            :title="t('Bloc de code')"
            @click="() => call(createCodeBlockCommand.key)"
          />
          <EditorButton
            :icon="RiDoubleQuotesL"
            :title="t('Citation')"
            @click="() => call(wrapInBlockquoteCommand.key)"
          />
        </div>
      </template>
      <div class="ml-auto">
        <EditorButton
          :icon="raw ? RiHtml5Line : RiMarkdownLine"
          :title="raw ? $t('Voir le HTML') : $t('Voir le markdown')"
          @click="raw = !raw"
        />
      </div>
    </div>
    <div class="p-1">
      <textarea
        v-if="raw"
        :value
        class="w-full text-sm"
        rows="10"
        @change="$emit('change', ($event.target as HTMLTextAreaElement).value)"
      />
      <Milkdown v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { markdownClasses, markdownContainerClasses, type HeadingTag } from '@datagouv/components-next'
import type { CmdKey } from '@milkdown/core'
import { Editor, rootCtx, defaultValueCtx, editorViewOptionsCtx } from '@milkdown/core'
import { configureMarkdown } from './Milkdown/configureMarkdown'
import type { Ctx } from '@milkdown/ctx'
import { history, redoCommand, undoCommand } from '@milkdown/plugin-history'
import { listener, listenerCtx } from '@milkdown/plugin-listener'
import {
  blockquoteAttr,
  bulletListAttr,
  codeBlockAttr,
  commonmark,
  createCodeBlockCommand,
  headingAttr,
  hrAttr,
  imageAttr,
  inlineCodeAttr,
  insertImageCommand,
  linkAttr,
  listItemAttr,
  orderedListAttr,
  paragraphAttr,
  strongAttr,
  toggleEmphasisCommand,
  toggleStrongCommand,
  wrapInBlockquoteCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
  wrapInOrderedListCommand,
} from '@milkdown/preset-commonmark'
import {
  insertTableCommand,
  gfm,
  columnResizingPlugin,
  tableCellSchema,
  tableHeaderSchema,
  tableSchema,
} from '@milkdown/preset-gfm'
import type { DOMOutputSpec } from '@milkdown/prose/model'
import type { NodeSchema } from '@milkdown/transformer'
import { callCommand } from '@milkdown/utils'
import { RiArrowGoBackLine, RiArrowGoForwardLine, RiBold, RiCodeSSlashLine, RiDoubleQuotesL, RiH1, RiH2, RiH3, RiH4, RiH5, RiH6, RiHtml5Line, RiItalic, RiLink, RiListOrdered, RiListUnordered, RiMarkdownLine, RiTable2 } from '@remixicon/vue'
import { Milkdown, useEditor } from '@milkdown/vue'
import { usePluginViewFactory, useWidgetViewFactory } from '@prosemirror-adapter/vue'
import { useDebounceFn } from '@vueuse/core'
import { clipboard } from '@milkdown/kit/plugin/clipboard'
import type { ImageModalForm } from '~/components/MarkdownEditor/ImageModal/ImageModalButton.vue'
import ImageModalButton from '~/components/MarkdownEditor/ImageModal/ImageModalButton.vue'
import { dsfrColumnResizingPlugin } from '~/components/MarkdownEditor/Milkdown/dsfrColumnResizingPlugin'
import { tableSelectorPlugin } from '~/components/MarkdownEditor/Milkdown/TableSelector/tableSelectorPlugin'
import { insertLinkCommand, linkEditPlugins } from '~/components/MarkdownEditor/Milkdown/LinkEdit'
import { configureEditTooltip } from '~/components/MarkdownEditor/Milkdown/LinkEdit/configureEditTooltip'
import { linkPreviewPlugins } from '~/components/MarkdownEditor/Milkdown/LinkPreview'
import { configurePreviewTooltip } from '~/components/MarkdownEditor/Milkdown/LinkPreview/configurePreviewTooltip'
import { useLinkPreview } from '~/components/MarkdownEditor/Milkdown/LinkPreview/useLinkPreview'
import { tableTooltip, tableTooltipCtx } from '~/components/MarkdownEditor/Milkdown/TableTooltip/tableTooltipCtx'
import TableTooltip from '~/components/MarkdownEditor/Milkdown/TableTooltip/TableTooltip.vue'
import EditorButton from '~/components/MarkdownEditor/EditorButton.vue'
import type { MarkdownEditorProps } from '~/components/MarkdownEditor/types'

import 'prosemirror-view/style/prosemirror.css'
import 'prosemirror-tables/style/tables.css'

const props = withDefaults(defineProps<MarkdownEditorProps>(), {
  disabled: false,
  headingLevels: 2,
  minHeading: 3,
  value: '',
})

const { t } = useTranslation()

const headingIcons = [RiH1, RiH2, RiH3, RiH4, RiH5, RiH6] as const
const headingLabels = [t('Titre'), t('Sous-titre'), t('Sous-sous-titre'), t('Sous-sous-sous-titre')]
const emit = defineEmits<{
  (event: 'change', value: string): void
  (event: 'editorMounted'): void
}>()

const raw = ref(false)
const onChange = useDebounceFn((markdown: string) => emit('change', markdown), 300)

const pluginViewFactory = usePluginViewFactory()
const widgetViewFactory = useWidgetViewFactory()

const { updateLink } = useLinkPreview()

const columnResizingPluginIndex = gfm.findIndex(plugin => plugin === columnResizingPlugin)
gfm[columnResizingPluginIndex] = dsfrColumnResizingPlugin

const gfmPlugins = [
  gfm,
  tableTooltip,
  tableTooltipCtx,
  (ctx: Ctx) => async () => {
    ctx.set(tableTooltip.key, {
      view: pluginViewFactory({
        component: TableTooltip,
      }),
    })
  },
  tableSelectorPlugin(widgetViewFactory),
].flat()

const editor = useEditor(root =>
  Editor.make()
    .config(configureMarkdown)
    .config((ctx) => {
      ctx.set(rootCtx, root)
      configureEditTooltip(ctx)
      configurePreviewTooltip(ctx, updateLink)
      ctx.set(defaultValueCtx, props.value)
      ctx.update(editorViewOptionsCtx, (prev) => {
        const prevAttr = prev.attributes

        return {
          ...prev,
          attributes: (state) => {
            const attrs = typeof prevAttr === 'function' ? prevAttr(state) : (prevAttr ?? {})
            attrs.id = props.id
            attrs['data-testid'] = 'markdown-editor'
            attrs['class'] = `min-h-24 w-full ${markdownContainerClasses.sm}`
            if (props.ariaLabelledBy) {
              attrs['aria-labelledby'] = props.ariaLabelledBy
            }
            else if (props.ariaLabel) {
              attrs.ariaLabel = props.ariaLabel
            }
            return {
              ...attrs,
            }
          },
          editable: () => !props.disabled,
        }
      })

      // The same look as the published text (MarkdownViewer, at its secondary size). The editor's DOM
      // differs a little: list items and table cells hold paragraphs, which lose their margins there.
      ctx.set(paragraphAttr.key, () => ({ class: markdownClasses.p }))
      ctx.set(headingAttr.key, node => ({ class: markdownClasses.heading(`h${node.attrs.level}` as HeadingTag) }))
      ctx.set(strongAttr.key, () => ({ class: markdownClasses.strong }))
      ctx.set(linkAttr.key, () => ({ class: markdownClasses.a }))
      ctx.set(bulletListAttr.key, () => ({ class: markdownClasses.ul }))
      ctx.set(orderedListAttr.key, () => ({ class: markdownClasses.ol }))
      ctx.set(listItemAttr.key, () => ({ class: `${markdownClasses.li} [&>p]:mb-0` }))
      ctx.set(blockquoteAttr.key, () => ({ class: markdownClasses.blockquote }))
      ctx.set(hrAttr.key, () => ({ class: markdownClasses.hr }))
      ctx.set(imageAttr.key, () => ({ class: markdownClasses.img }))
      ctx.set(inlineCodeAttr.key, () => ({ class: markdownClasses.codeInEditor }))
      ctx.set(codeBlockAttr.key, () => ({ pre: { class: `${markdownClasses.pre} ${markdownClasses.preWrap}` }, code: { class: markdownClasses.preCode } }))
      // The row and column handles sit outside the table. Scroll the padded wrapper instead.
      ctx.update(tableSchema.key, withClasses(
        `${markdownClasses.table.sm} [&_tr:not(:last-child)>*]:border-b`,
        'pt-4 pl-4 overflow-x-auto animate-banner-table-fade [animation-timeline:scroll(self_inline)] [&>table]:overflow-visible [&>table]:max-w-none [&>table]:animate-none',
      ))
      ctx.update(tableHeaderSchema.key, withClasses(`${markdownClasses.cell} ${markdownClasses.th} [&>p]:m-0`))
      ctx.update(tableCellSchema.key, withClasses(`${markdownClasses.cell} [&>p]:m-0`))
      ctx.get(listenerCtx).markdownUpdated((_ctx, markdown, _prevMarkdown) => onChange(markdown))
      ctx.get(listenerCtx).mounted((_ctx) => {
        emit('editorMounted')
      })
    })
    .use(commonmark)
    .use(clipboard)
    .use(gfmPlugins)
    .use(history)
    .use(linkEditPlugins)
    .use(linkPreviewPlugins)
    .use(listener),
)

// Adds classes to the element a node renders, for the nodes that take no attributes (tables).
function withClasses(classes: string, wrapperClasses?: string) {
  return (prev: (ctx: Ctx) => NodeSchema) => (ctx: Ctx): NodeSchema => {
    const schema = prev(ctx)
    return {
      ...schema,
      toDOM: (node) => {
        const element = addClasses(schema.toDOM!(node), classes)
        return wrapperClasses ? ['div', { class: wrapperClasses }, element] : element
      },
    }
  }
}

function addClasses(spec: DOMOutputSpec, classes: string): DOMOutputSpec {
  if (!Array.isArray(spec)) return spec
  const [tag, attrs, ...children] = spec
  if (attrs && typeof attrs === 'object' && !Array.isArray(attrs) && !(attrs instanceof Node)) {
    return [tag, { ...attrs, class: [attrs.class, classes].filter(Boolean).join(' ') }, ...children]
  }
  return [tag, { class: classes }, ...(attrs === undefined ? [] : [attrs]), ...children]
}

function call<T>(command: CmdKey<T>, payload?: T) {
  return editor.get()?.action(callCommand(command, payload))
}
</script>
