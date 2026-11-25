<template>
  <div
    class="simple-banner"
    :class="{ 'simple-banner--text': textOnly }"
    :data-type="tone"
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
import { computed, Comment, Fragment, provide, Text, useSlots, type Component, type VNode } from 'vue'
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine } from '@remixicon/vue'
import TranslationT from './TranslationT.vue'
import { insideBannerKey } from './bannerContext'

// The banner tones are the status tones of `Badge`, with the same colours.
type SimpleBannerTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'
// Former names, still accepted: `primary-frame` is now `primary`, `gray` and `pink` are now `neutral`.
type DeprecatedSimpleBannerType = 'primary-frame' | 'gray' | 'pink'

const props = defineProps<{
  type: SimpleBannerTone | DeprecatedSimpleBannerType
}>()

const slots = useSlots()

provide(insideBannerKey, true)

const deprecatedTypes: Record<DeprecatedSimpleBannerType, SimpleBannerTone> = {
  'primary-frame': 'primary',
  'gray': 'neutral',
  'pink': 'neutral',
}
const tone = computed<SimpleBannerTone>(() => deprecatedTypes[props.type as DeprecatedSimpleBannerType] ?? props.type)

// Neutral carries no status, so it gets no status icon.
const icons: Record<SimpleBannerTone, Component | null> = {
  neutral: null,
  primary: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
}
const icon = computed(() => icons[tone.value])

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
/* Same colours as `Badge`: the tone colour for the text, its light colour for the
   surface and the tone colour at 20 % for the border. */
.simple-banner {
  --simple-banner-accent: var(--color-gray-plain);
  --simple-banner-surface: var(--color-gray-lower);
  box-sizing: border-box;
  width: 100%;
  padding: calc(var(--spacing) * 4);
  border: 1px solid color-mix(in oklab, var(--simple-banner-accent) 20%, transparent);
  border-radius: var(--radius-md);
  background: var(--simple-banner-surface);
  color: var(--simple-banner-accent);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}
.simple-banner--text {
  display: flex;
  align-items: flex-start;
  gap: calc(var(--spacing) * 3);
}
.simple-banner[data-type="primary"] {
  --simple-banner-accent: var(--color-new-info);
  --simple-banner-surface: var(--color-new-info-light);
}
.simple-banner[data-type="success"] {
  --simple-banner-accent: var(--color-new-success);
  --simple-banner-surface: var(--color-new-success-light);
}
.simple-banner[data-type="warning"] {
  --simple-banner-accent: var(--color-new-warning);
  --simple-banner-surface: var(--color-new-warning-light);
}
.simple-banner[data-type="danger"] {
  --simple-banner-accent: var(--color-new-error);
  --simple-banner-surface: var(--color-new-error-light);
}
.simple-banner__icon {
  flex: 0 0 calc(var(--spacing) * 4);
  width: calc(var(--spacing) * 4);
  height: calc(var(--spacing) * 4);
  /* Centre the 16px icon on the first line of text. */
  margin-top: calc((1lh - var(--spacing) * 4) / 2);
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
/* Links stand out from the message the way Geist project banners do it: a darker
   shade of the tone, medium weight, and a lighter underline that darkens on hover.
   Buttons rendered as links keep their own style. */
.simple-banner :deep(a:not(.branded-button)),
.simple-banner :deep(a:not(.branded-button):visited) {
  --underline-img: none;
  background-image: none;
  color: color-mix(in oklab, var(--simple-banner-accent), black 30%) !important;
  font-weight: var(--font-weight-medium);
  text-decoration: underline;
  text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
}
@media (hover: hover) {
  .simple-banner :deep(a:not(.branded-button):hover) {
    text-decoration-color: currentColor;
  }
}
.simple-banner :deep(a:not(.branded-button):active) {
  text-decoration-color: currentColor;
}
.simple-banner :deep(a:not(.branded-button):focus-visible) {
  border-radius: 2px;
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
}
</style>
