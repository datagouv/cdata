<template>
  <div
    class="simple-banner"
    :class="{ 'simple-banner--text': textOnly }"
    :data-type="type"
  >
    <template v-if="textOnly">
      <component
        :is="icon"
        v-if="icon"
        class="simple-banner__icon"
        aria-hidden="true"
        focusable="false"
      />
      <div class="simple-banner__content">
        <slot />
      </div>
    </template>
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
import { computed, Comment, Fragment, Text, useSlots, type Component, type VNode } from 'vue'
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine } from '@remixicon/vue'
import TranslationT from './TranslationT.vue'

type SimpleBannerType = 'primary' | 'primary-frame' | 'warning' | 'gray' | 'danger' | 'success' | 'pink'

const props = defineProps<{
  type: SimpleBannerType
}>()

const slots = useSlots()

// Gray and pink carry no status, so they get no status icon.
const icons: Record<SimpleBannerType, Component | null> = {
  'primary': RiInformationLine,
  'primary-frame': RiInformationLine,
  'warning': RiAlertLine,
  'success': RiCheckboxCircleLine,
  'danger': RiErrorWarningLine,
  'gray': null,
  'pink': null,
}
const icon = computed(() => icons[props.type])

// Structured slots (illustrations, grids, buttons…) already compose their own
// layout, and some parents add `flex` to the banner: keep their direct children
// untouched and only add the icon and the text container to plain text slots
// (text, paragraphs, inline elements and translated sentences).
function isTextOnly(nodes: Array<VNode>): boolean {
  return nodes.every((node) => {
    if (node.type === Text || node.type === Comment) return true
    if (node.type === Fragment && Array.isArray(node.children)) return isTextOnly(node.children as Array<VNode>)
    // A translated sentence, possibly with a link in it, is still plain text.
    if (node.type === TranslationT) return true
    if (typeof node.type === 'string' && ['p', 'a', 'span', 'strong', 'em'].includes(node.type)) {
      return typeof node.children === 'string' || (Array.isArray(node.children) && isTextOnly(node.children as Array<VNode>))
    }
    return false
  })
}

const textOnly = computed(() => isTextOnly(slots.default?.() || []))
</script>

<style scoped>
.simple-banner {
  --simple-banner-surface: var(--color-gray-some);
  --simple-banner-border: var(--color-gray-default);
  --simple-banner-accent: var(--color-gray-secondary);
  box-sizing: border-box;
  width: 100%;
  padding: calc(var(--spacing) * 4);
  border: 1px solid var(--simple-banner-border);
  border-radius: var(--radius-md);
  background: var(--simple-banner-surface);
  color: var(--color-new-gray-dark);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}
.simple-banner:is([data-type="primary"], [data-type="primary-frame"], [data-type="warning"], [data-type="success"], [data-type="danger"]) {
  color: var(--simple-banner-accent);
}
.simple-banner--text {
  display: flex;
  align-items: flex-start;
  gap: calc(var(--spacing) * 3);
}
.simple-banner[data-type="primary"] {
  --simple-banner-surface: var(--color-new-info-light);
  --simple-banner-border: var(--color-new-info-light-hover);
  --simple-banner-accent: var(--color-new-info);
}
.simple-banner[data-type="primary-frame"] {
  --simple-banner-surface: var(--color-white);
  --simple-banner-border: var(--color-new-primary);
  --simple-banner-accent: var(--color-new-primary);
}
.simple-banner[data-type="warning"] {
  --simple-banner-surface: var(--color-new-warning-light);
  --simple-banner-border: var(--color-new-warning-light-hover);
  --simple-banner-accent: var(--color-new-warning);
}
.simple-banner[data-type="success"] {
  --simple-banner-surface: var(--color-success-lightest);
  --simple-banner-border: var(--color-new-success-light);
  --simple-banner-accent: var(--color-new-success);
}
.simple-banner[data-type="danger"] {
  --simple-banner-surface: var(--color-danger-lightest);
  --simple-banner-border: var(--color-new-error-light-hover);
  --simple-banner-accent: var(--color-new-error);
}
.simple-banner[data-type="pink"] {
  --simple-banner-surface: var(--color-pink-softest);
  --simple-banner-border: var(--color-pink-soft);
}
.simple-banner__icon {
  flex: 0 0 calc(var(--spacing) * 4);
  width: calc(var(--spacing) * 4);
  height: calc(var(--spacing) * 4);
  /* Centre the 16px icon on the first line of text. */
  margin-top: calc((1lh - var(--spacing) * 4) / 2);
  color: var(--simple-banner-accent);
}
.simple-banner__content {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
/* DSFR gives paragraphs their own size and margin: keep the banner's text size
   and only space consecutive paragraphs. Utility classes still win. */
.simple-banner :deep(p) {
  margin: 0;
  font-size: inherit;
  line-height: inherit;
}
.simple-banner :deep(p + p) {
  margin-top: calc(var(--spacing) * 2);
}
.simple-banner :deep(a),
.simple-banner :deep(a:visited) {
  --underline-img: none;
  background-image: none;
  color: inherit !important;
  font-weight: var(--font-weight-normal);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
@media (hover: hover) {
  .simple-banner :deep(a:hover) {
    color: var(--color-new-primary) !important;
  }
}
.simple-banner :deep(a:active),
.simple-banner :deep(a:focus-visible) {
  color: var(--color-new-primary) !important;
}
.simple-banner :deep(a:focus-visible) {
  outline: 2px solid var(--color-new-focus);
  outline-offset: 3px;
}
</style>
