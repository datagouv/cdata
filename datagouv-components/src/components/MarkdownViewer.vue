<!-- eslint-disable vue/no-v-html -->
<template>
  <div
    ref="contentRef"
    v-bind="$attrs"
    :class="markdownContainerClasses[size]"
    @click="toggleCodeBlock"
    v-html="html"
  />
  <!-- The HTML comes from formatMarkdown with its final shape: only the Copy buttons are mounted
       after it, in the empty slot of each code block header, which already has their size. -->
  <Teleport
    v-for="block in copyBlocks"
    :key="block.id"
    :to="block.host"
  >
    <CopyButton
      :text="block.text"
      :label="t('Copier le code')"
      :copied-label="t('Code copié !')"
      variant="icon"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import CopyButton from './CopyButton.vue'
import { expandReadMoreKey } from './readMoreContext'
import { formatMarkdown, markdownContainerClasses, type MarkdownSize } from '../functions/markdown'
import { useTranslation } from '../composables/useTranslation'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  content: string
  minHeading?: 1 | 2 | 3 | 4 | 5 | 6
  noHeadings?: boolean
  // md (16 px): the main text of a page (description of a dataset, an API, a reuse…, posts).
  // sm (14 px): secondary text (description of a resource, assistant and support answers).
  size?: MarkdownSize
  // Only for content written by the team, see formatMarkdown.
  followLinks?: boolean
  // For untrusted generated content (assistant replies): images render as their alt text,
  // and external links open in a new tab without referrer.
  generated?: boolean
  // v-html replaces the DOM on every chunk. Wait for the final message before
  // adding controls that could lose focus or reset their expanded state.
  streaming?: boolean
  // See formatMarkdown: for a content shown next to another one that may have the same headings.
  idPrefix?: string
}>(), {
  minHeading: 3,
  size: 'sm',
  noHeadings: false,
  followLinks: false,
  generated: false,
})

const { t } = useTranslation()

const html = computed(() => formatMarkdown(props.content, {
  minDepth: props.minHeading,
  noHeadings: props.noHeadings,
  followLinks: props.followLinks,
  generated: props.generated,
  streaming: props.streaming,
  size: props.size,
  idPrefix: props.idPrefix,
  labels: {
    footnotes: t('Notes'),
    footnoteBack: index => t('Revenir à l’appel de note {number}', { number: index + 1 }),
    code: t('Code'),
    expandCode: lines => t('Afficher les {count} lignes', { count: lines }),
    collapseCode: t('Replier le code'),
    headingLink: title => t('Lien vers la section « {title} »', { title }),
  },
}))

type CopyBlock = {
  id: number
  // The empty slot of the code block header.
  host: HTMLElement
  // The whole code, collapsed lines included.
  text: string
}

const contentRef = useTemplateRef<HTMLElement>('contentRef')
const copyBlocks = shallowRef<Array<CopyBlock>>([])
let nextId = 0

function mountCopyButtons() {
  if (props.streaming) return
  copyBlocks.value = [...contentRef.value?.querySelectorAll<HTMLElement>('[data-copy]') ?? []].map(host => ({
    id: nextId++,
    host,
    text: host.closest('[data-code-block]')?.querySelector('pre')?.textContent?.replace(/\n$/, '') ?? '',
  }))
}

const expandReadMore = inject(expandReadMoreKey, null)

function toggleCodeBlock(event: MouseEvent) {
  const button = (event.target as Element).closest('[data-code-toggle]')
  const block = button?.closest('[data-code-block]')
  if (!button || !block) return
  const collapse = !block.hasAttribute('data-collapsed')
  block.toggleAttribute('data-collapsed', collapse)
  button.setAttribute('aria-expanded', String(!collapse))
  // Collapsing a long block may leave the reader far below it: bring its end back in view.
  if (collapse) button.scrollIntoView({ block: 'nearest' })
  else expandReadMore?.()
}

// A code block or a table that scrolls sideways takes the keyboard focus, so it can be scrolled
// with the arrow keys (as CodeBlock does). Only those that scroll: the others would be useless
// stops. Updated when the width changes.
function updateScrollFocus() {
  if (props.streaming) return
  contentRef.value?.querySelectorAll<HTMLElement>('pre, table').forEach((element) => {
    if (element.scrollWidth > element.clientWidth) element.tabIndex = 0
    else element.removeAttribute('tabindex')
  })
}

let resizeObserver: ResizeObserver | null = null

// v-html replaces the whole content: drop the Copy buttons first, then mount them in the new DOM.
watch(html, () => {
  copyBlocks.value = []
}, { flush: 'pre' })
watch([html, () => props.streaming], () => {
  mountCopyButtons()
  updateScrollFocus()
}, { flush: 'post' })

onMounted(() => {
  mountCopyButtons()
  updateScrollFocus()
  if (contentRef.value) {
    resizeObserver = new ResizeObserver(updateScrollFocus)
    resizeObserver.observe(contentRef.value)
  }
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>
