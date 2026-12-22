<template>
  <component
    :is="to ? AppLink : isButton ? 'button' : 'span'"
    :to
    :type="isButton ? 'button' : undefined"
    :aria-pressed="pressed"
    class="inline-flex gap-1 max-w-full min-h-6 rounded-xl shadow-[inset_0_0_0_1px_var(--border-default-grey)] text-xs/[18px] font-normal"
    :class="[stateClasses, displayedIcon && typeof displayedIcon !== 'string' ? 'pl-1.5 pr-2' : 'px-2', wrap ? WRAP_CLASSES : 'items-center py-0.5']"
    :title="truncatedTitle"
    @click="toggle"
    @pointerenter="updateTruncation"
    @focus="updateTruncation"
  >
    <img
      v-if="typeof displayedIcon === 'string'"
      :src="displayedIcon"
      alt=""
      class="flex-none object-contain"
      :class="iconClasses"
    >
    <component
      :is="displayedIcon"
      v-else-if="displayedIcon"
      class="flex-none"
      :class="iconClasses"
      aria-hidden="true"
    />
    <!-- One line: a tag that does not fit is cut with an ellipsis. The full text stays in the
         accessible name, and in a title when it is cut. overflow-x: clip (not hidden) keeps the
         descenders, which the trimmed text box would otherwise lose.
         Wrapping: the natural text box (no trim) is kept so two lines of text fit in the tag
         instead of the first line's ascenders and last line's descenders spilling over its
         rounded border. -->
    <span
      ref="text"
      class="min-w-0"
      :class="wrap
        ? '[overflow-wrap:anywhere]'
        : 'whitespace-nowrap text-ellipsis [text-box:trim-both_cap_alphabetic] [overflow-x:clip]'"
    >
      <!-- Gives the button an accessible name built from its own content: "Supprimer transport" -->
      <span
        v-if="dismissible"
        class="sr-only"
      >{{ `${t('Supprimer')} ` }}</span>
      <span ref="label"><slot /></span>
    </span>
  </component>
</template>

<script setup lang="ts">
import { RiCloseLine } from '@remixicon/vue'
import { computed, ref, useAttrs, useTemplateRef, type Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useTranslation } from '../composables/useTranslation'
import AppLink from './AppLink.vue'

const props = defineProps<{
  // A string is an image URL, e.g. the SVG of a dataset label
  icon?: Component | string
  to?: RouteLocationRaw
  // Removes the tag on click: shows a cross in place of the icon
  dismissible?: boolean
  // Wraps a long text instead of cutting it, when the end of the text is what tells the tags
  // apart (a suggested question, a theme and its sub-theme).
  wrap?: boolean
}>()

// Left unbound, the tag is not a toggle and gets no aria-pressed at all
const pressed = defineModel<boolean | undefined>('pressed', { default: undefined })

const { t } = useTranslation()
const attrs = useAttrs()
const isButton = computed(() => !props.to && (props.dismissible || !!attrs.onClick || pressed.value !== undefined))
const displayedIcon = computed(() => props.dismissible ? RiCloseLine : props.icon)

// A wrapped tag is often a button (a suggestion, a Toggletip trigger), which centers its text:
// its lines are aligned on the left, and its icon faces the first line. The icon box is one
// line high, so the 14px icon is centered on that line; 3px of padding make a one-line tag
// exactly min-h-6, so it lines up like a one-line tag that does not wrap.
const WRAP_CLASSES = 'items-start py-[3px] text-left'
const iconClasses = computed(() => props.wrap ? 'w-3.5 h-[18px]' : 'size-3.5')

const text = useTemplateRef<HTMLElement>('text')
const label = useTemplateRef<HTMLElement>('label')
const truncatedTitle = ref<string | undefined>(undefined)

// Checked when the pointer or the focus reaches the tag, so nothing is measured on render.
function updateTruncation() {
  const element = text.value
  truncatedTitle.value = element && element.scrollWidth > element.clientWidth
    ? label.value?.textContent?.trim()
    : undefined
}

function toggle() {
  if (pressed.value !== undefined) pressed.value = !pressed.value
}

const stateClasses = computed(() => {
  if (pressed.value) {
    return 'text-(--text-inverted-blue-france) bg-(--background-action-high-blue-france) focus-visible:outline-(--border-active-blue-france)'
  }
  if (props.to || isButton.value) {
    return [
      'text-(--text-label-grey) bg-transparent bg-none',
      'hover:text-(--text-action-high-blue-france) hover:bg-(--background-action-low-blue-france)',
      'focus-visible:text-(--text-action-high-blue-france) focus-visible:bg-(--background-action-low-blue-france) focus-visible:outline-(--border-active-blue-france)',
      'active:bg-(--background-action-low-blue-france-active)',
      'disabled:text-(--text-disabled-grey) disabled:bg-(--background-disabled-grey)',
    ].join(' ')
  }
  return 'text-(--text-label-grey) bg-transparent'
})
</script>
