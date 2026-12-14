<!-- eslint-disable vue/no-v-html -->
<template>
  <div>
    <div
      ref="contentRef"
      :key="richBlocks ? 'rich' : 'plain'"
      :class="markdownContentClasses[size]"
      :data-rich="richBlocks ? '' : undefined"
      v-html="html"
    />
    <!--
      The code header is filled by Vue components teleported into an empty host placed next to
      each <pre> once mounted. The rendered HTML is never rewritten: no innerHTML, no string
      concatenation, no inline handler; events stay in Vue. On the server nothing is teleported;
      CSS reserves the header room on the <pre>, so nothing jumps.
    -->
    <template v-if="mounted">
      <Teleport
        v-for="block in blocks"
        :key="block.id"
        :to="block.host"
      >
        <!-- As in CodeBlock (metadata): the language, then Copy. -->
        <span class="rich-block-code-language">{{ block.language }}</span>
        <CopyButton
          :text="block.text"
          :label="t('Copier le code')"
          :copied-label="t('Code copié !')"
          variant="icon"
        />
      </Teleport>
      <template
        v-for="block in blocks"
        :key="block.id"
      >
        <Teleport
          v-if="block.toggleHost"
          :to="block.toggleHost"
        >
          <button
            type="button"
            class="rich-block-code-toggle"
            :aria-expanded="block.expanded"
            :aria-controls="block.preId"
            @click="toggleBlock(block)"
          >
            <component
              :is="block.expanded ? RiArrowUpSLine : RiArrowDownSLine"
              class="size-4"
              aria-hidden="true"
            />
            {{ block.expanded ? t('Replier le code') : t('Afficher les {count} lignes', { count: block.lines }) }}
          </button>
        </Teleport>
      </template>
      <Teleport
        v-for="anchor in anchors"
        :key="anchor.id"
        :to="anchor.host"
      >
        <RiLinkM
          class="size-4"
          aria-hidden="true"
        />
      </Teleport>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { RiArrowDownSLine, RiArrowUpSLine, RiLinkM } from '@remixicon/vue'
import CopyButton from './CopyButton.vue'
import { formatMarkdown, markdownContentClasses } from '../functions/markdown'
import { useTranslation } from '../composables/useTranslation'

const props = withDefaults(defineProps<{
  content: string
  minHeading?: 1 | 2 | 3 | 4 | 5 | 6
  noHeadings?: boolean
  // md (16 px): the main text of a page (description of a dataset, an API, a reuse…, posts).
  // sm (14 px): secondary text (description of a resource, assistant and support answers).
  size?: 'sm' | 'md'
  // Only for content written by the team, see formatMarkdown.
  followLinks?: boolean
  // For untrusted generated content (assistant replies): images render as their alt text,
  // and external links open in a new tab without referrer.
  generated?: boolean
  // A header on code blocks (the language and a Copy button), long blocks collapsed, and a link
  // next to each heading.
  richBlocks?: boolean
}>(), {
  minHeading: 3,
  size: 'sm',
  noHeadings: false,
  followLinks: false,
  generated: false,
  richBlocks: true,
})

const { t } = useTranslation()

const html = computed(() => formatMarkdown(props.content, {
  minDepth: props.minHeading,
  noHeadings: props.noHeadings,
  followLinks: props.followLinks,
  generated: props.generated,
  footnoteLabel: t('Notes'),
  footnoteBackLabel: (index: number) => t('Revenir à l’appel de note {number}', { number: index + 1 }),
}))

type Block = {
  id: number
  // Empty element the header is teleported into.
  host: HTMLElement
  // The text the Copy button copies.
  text: string
  language: string
  wrapper: HTMLElement
  // Long blocks only: where the Show all / Collapse button goes.
  toggleHost: HTMLElement | null
  preId: string
  lines: number
  expanded: boolean
}

type Anchor = {
  id: number
  // The <a> the link icon is teleported into.
  host: HTMLElement
}

// A block longer than this is collapsed to COLLAPSED_LINES (set in CSS). A little more than the
// lines shown, so a block is never collapsed to hide only one or two lines.
const COLLAPSE_AFTER_LINES = 20

const contentRef = useTemplateRef<HTMLElement>('contentRef')
const mounted = ref(false)
const blocks = ref<Block[]>([])
const anchors = ref<Anchor[]>([])
let nextId = 0
const uid = useId()

// rehype-highlight keeps the language written after the backticks as a language-x class.
function codeLanguage(pre: HTMLElement) {
  return pre.querySelector('code')?.className.match(/(?:^|\s)language-(\S+)/)?.[1] ?? t('Code')
}

// ![alt](url "Caption"): an image alone in its paragraph becomes a figure, its title the
// caption. The alt text stays for screen readers and is not repeated. The caption is set
// with textContent, never parsed as HTML.
function addCaptions(container: HTMLElement) {
  container.querySelectorAll<HTMLImageElement>('p > img[title]').forEach((img) => {
    const paragraph = img.parentElement!
    const caption = img.title.trim()
    if (!caption || paragraph.children.length > 1 || paragraph.textContent?.trim()) return
    const figure = document.createElement('figure')
    const figcaption = document.createElement('figcaption')
    figcaption.textContent = caption
    img.removeAttribute('title')
    paragraph.replaceWith(figure)
    figure.append(img, figcaption)
  })
}

function addCodeHeaders(container: HTMLElement) {
  blocks.value = [...container.querySelectorAll<HTMLElement>('pre')].map((pre) => {
    const wrapper = document.createElement('div')
    wrapper.className = 'rich-block rich-block-code'
    const host = document.createElement('div')
    host.className = 'rich-block-code-header'
    pre.before(wrapper)
    wrapper.append(pre, host)
    const id = nextId++
    const text = (pre.querySelector('code') ?? pre).textContent?.replace(/\n$/, '') ?? ''
    const lines = text.split('\n').length
    let toggleHost: HTMLElement | null = null
    if (lines > COLLAPSE_AFTER_LINES) {
      pre.id = `${uid}-code-${id}`
      wrapper.dataset.collapsed = ''
      toggleHost = document.createElement('div')
      toggleHost.className = 'rich-block-code-footer'
      wrapper.append(toggleHost)
    }
    return { id, host, text, language: codeLanguage(pre), wrapper, toggleHost, preId: pre.id, lines, expanded: false }
  })
}

function toggleBlock(block: Block) {
  block.expanded = !block.expanded
  if (block.expanded) {
    delete block.wrapper.dataset.collapsed
  }
  else {
    block.wrapper.dataset.collapsed = ''
    // Collapsing a long block may leave the reader far below it: bring its end back in view.
    block.toggleHost?.scrollIntoView({ block: 'nearest' })
  }
}

// As on GitHub: a link to each heading, shown when the heading is hovered or the link focused.
// It sits next to the heading, not inside it, so the heading's accessible name stays its text.
// Its href is the heading's own id, already prefixed by the sanitizer. Headings turned into
// divs (noHeadings) and the footnotes title are left alone.
function addHeadingAnchors(container: HTMLElement) {
  anchors.value = [...container.querySelectorAll<HTMLElement>(':is(h1, h2, h3, h4, h5, h6)[id]')]
    .filter(heading => !heading.closest('.footnotes'))
    .map((heading) => {
      const wrapper = document.createElement('div')
      wrapper.className = 'markdown-heading'
      const anchor = document.createElement('a')
      anchor.className = 'markdown-heading-anchor'
      anchor.href = `#${heading.id}`
      anchor.setAttribute('aria-label', t('Lien vers la section « {title} »', { title: heading.textContent?.trim() ?? '' }))
      heading.before(wrapper)
      wrapper.append(heading, anchor)
      return { id: nextId++, host: anchor }
    })
}

// Two contents on one page (a dataset and one of its resources) can share an id: both have a
// "Méthodologie" heading or a footnote 1, and their links would all lead to the first. Ids
// already taken in the page by another element get a suffix (-2, -3…), and the links of this content
// follow. The first keeps its id, so links shared to it still work. Ids come from the sanitizer
// and links are only compared as strings; the new id is set as an attribute, never as HTML.
function dedupeIds(container: HTMLElement) {
  const renamed = new Map<string, string>()
  container.querySelectorAll<HTMLElement>('[id]').forEach((element) => {
    const id = element.id
    if (document.getElementById(id) === element) return
    let n = 2
    while (document.getElementById(`${id}-${n}`)) n++
    element.id = `${id}-${n}`
    renamed.set(id, element.id)
  })
  if (!renamed.size) return
  container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
    const target = renamed.get(decodeHash(link.getAttribute('href')!.slice(1)))
    if (target) link.setAttribute('href', `#${target}`)
  })
  // Footnote calls are described by the footnotes title.
  container.querySelectorAll<HTMLElement>('[aria-describedby]').forEach((element) => {
    const ids = element.getAttribute('aria-describedby')!.split(/\s+/)
    element.setAttribute('aria-describedby', ids.map(id => renamed.get(id) ?? id).join(' '))
  })
}

function decodeHash(hash: string) {
  try {
    return decodeURIComponent(hash)
  }
  catch {
    return hash
  }
}

// A code block or a table that scrolls sideways takes the keyboard focus, so it can be scrolled
// with the arrow keys (as CodeBlock does). Only those that scroll: the others would be useless
// stops. Updated when the width changes.
function updateScrollFocus() {
  contentRef.value?.querySelectorAll<HTMLElement>('pre, table').forEach((element) => {
    if (element.scrollWidth > element.clientWidth) element.tabIndex = 0
    else element.removeAttribute('tabindex')
  })
}

let resizeObserver: ResizeObserver | null = null

function decorate() {
  blocks.value = []
  anchors.value = []
  const container = contentRef.value
  if (!container) return
  dedupeIds(container)
  addCaptions(container)
  if (props.richBlocks) {
    addCodeHeaders(container)
    addHeadingAnchors(container)
  }
  updateScrollFocus()
  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(updateScrollFocus)
  resizeObserver.observe(container)
}

// v-html replaces the whole content: drop the teleports first, then decorate the new DOM.
watch([html, () => props.richBlocks], () => {
  blocks.value = []
  anchors.value = []
}, { flush: 'pre' })
watch([html, () => props.richBlocks], decorate, { flush: 'post' })

onMounted(() => {
  mounted.value = true
  decorate()
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>
