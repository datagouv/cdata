<template>
  <div
    class="simple-banner"
    :class="{
      'simple-banner--text': withIcon,
      'simple-banner--bar': variant === 'bar',
      'simple-banner--sm': size === 'sm',
      'simple-banner--outline': appearance === 'outline',
    }"
    :data-type="tone"
  >
    <template v-if="withIcon">
      <component
        :is="resolvedIcon"
        v-if="resolvedIcon"
        class="simple-banner__icon"
        aria-hidden="true"
        focusable="false"
      />
      <div class="simple-banner__content">
        <template v-if="withTitle">
          <div class="simple-banner__title">
            <slot name="title">
              {{ title }}
            </slot>
          </div>
          <div
            v-if="$slots.default"
            class="simple-banner__description"
          >
            <slot />
          </div>
        </template>
        <template v-else>
          <strong
            v-if="label"
            class="simple-banner__label"
          >{{ label }}&nbsp;: </strong>
          <slot />
        </template>
        <span
          v-if="$slots.action"
          class="simple-banner__action"
        >
          <slot name="action" />
        </span>
      </div>
    </template>
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
import { computed, Comment, Fragment, provide, ref, Text, useSlots, type Component, type VNode } from 'vue'
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine } from '@remixicon/vue'
import TranslationT from './TranslationT.vue'
import { bannerDisabledKey, insideBannerKey } from './bannerContext'

// The banner tones are the status tones of `Badge`, with the same colours.
type SimpleBannerTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'
// Former names, still accepted: `primary-frame` is now `primary`, `gray` and `pink` are now `neutral`.
type DeprecatedSimpleBannerType = 'primary-frame' | 'gray' | 'pink'

const props = withDefaults(defineProps<{
  type: SimpleBannerTone | DeprecatedSimpleBannerType
  // Bold first line, like the title of `BannerAction`.
  title?: string
  // Short topic in front of the text, one or two words: « Lecture seule : … ».
  label?: string
  // Replaces the icon of the tone; `null` shows no icon.
  icon?: Component | null
  // `card` sits in the content; `bar` spans its container (top of the site, top of a
  // preview), with its content centred and no rounded corners.
  variant?: 'card' | 'bar'
  // `sm` for a message next to a form field.
  size?: 'sm' | 'md'
  // `outline`: no surface, a border only, for a quieter message.
  appearance?: 'filled' | 'outline'
}>(), {
  title: undefined,
  label: undefined,
  icon: undefined,
  variant: 'card',
  size: 'md',
  appearance: 'filled',
})

const slots = useSlots()

provide(insideBannerKey, true)
provide(bannerDisabledKey, ref(false))

const deprecatedTypes: Record<DeprecatedSimpleBannerType, SimpleBannerTone> = {
  'primary-frame': 'primary',
  'gray': 'neutral',
  'pink': 'neutral',
}
const tone = computed<SimpleBannerTone>(() => deprecatedTypes[props.type as DeprecatedSimpleBannerType] ?? props.type)

// Neutral is plain information: it gets the information icon, in grey.
const icons: Record<SimpleBannerTone, Component | null> = {
  neutral: RiInformationLine,
  primary: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
}
const resolvedIcon = computed(() => props.icon === undefined ? icons[tone.value] : props.icon)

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
const withTitle = computed(() => !!props.title || !!slots.title)
// With a title, the text block is the banner's own: whatever the description holds
// (a list, a button…) sits under the title, next to the icon.
const withIcon = computed(() => textOnly.value || withTitle.value || !!props.label)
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
.simple-banner[data-type="warning"] .simple-banner__icon {
  --simple-banner-icon-offset: 0;
}
.simple-banner__icon {
  flex: 0 0 calc(var(--spacing) * 4);
  width: calc(var(--spacing) * 4);
  height: calc(var(--spacing) * 4);
  /* Centre the 16px icon on the first line of text, then align it optically: the
     line box centre sits above the visual centre of mostly lowercase text, so round
     icons go down by 0.09em. The warning triangle, whose weight is at the bottom,
     already looks centred and keeps no offset. */
  margin-top: calc((1lh - var(--spacing) * 4) / 2);
  translate: 0 var(--simple-banner-icon-offset, 0.09em);
}
.simple-banner__content {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
/* A button starting a row under the text: its label, not its padding, lines up with the text. */
.simple-banner__content :deep(.branded-button:first-child) {
  /* A visual shift: a negative margin would make the row too narrow for the label. */
  translate: calc(var(--spacing) * -2) 0;
}
.simple-banner__title {
  font-weight: var(--font-weight-bold);
}
.simple-banner__label {
  font-weight: var(--font-weight-semibold);
}
.simple-banner__action {
  margin-inline-start: calc(var(--spacing) * 2);
}
/* Small: next to a form field. */
.simple-banner--sm {
  padding: calc(var(--spacing) * 2) calc(var(--spacing) * 3);
}
.simple-banner--sm.simple-banner--text {
  gap: calc(var(--spacing) * 2);
}
/* Outline: no surface, a stronger border. */
.simple-banner--outline {
  border-color: color-mix(in oklab, var(--simple-banner-accent) 35%, transparent);
  background: transparent;
}
.simple-banner__description {
  margin-top: var(--spacing);
}
.simple-banner :deep(ul) {
  margin: 0;
  padding-left: calc(var(--spacing) * 5);
}
.simple-banner :deep(li) {
  padding: 0;
}
/* Bar: spans its container, content centred, a bottom border only. */
.simple-banner--bar {
  padding: calc(var(--spacing) * 2.5) calc(var(--spacing) * 4);
  border-width: 0 0 1px;
  border-radius: 0;
}
.simple-banner--bar.simple-banner--text {
  justify-content: center;
}
.simple-banner--bar .simple-banner__content {
  flex: 0 1 auto;
}
.simple-banner--bar .simple-banner__title,
.simple-banner--bar .simple-banner__description {
  display: inline;
  margin: 0;
}
.simple-banner--bar .simple-banner__description {
  margin-inline-start: var(--spacing);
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
/* Links keep the colour of the text and stand out by their weight, with a lighter
   underline that darkens on hover (after Geist project banners).
   Buttons rendered as links keep their own style. */
.simple-banner :deep(:is(a:not(.branded-button), .banner-link)),
.simple-banner :deep(a:not(.branded-button):visited) {
  --underline-img: none;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  color: inherit !important;
  font-weight: var(--font-weight-medium);
  text-decoration: underline;
  text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
}
@media (hover: hover) {
  .simple-banner :deep(:is(a:not(.branded-button), .banner-link):hover) {
    text-decoration-color: currentColor;
  }
}
.simple-banner :deep(:is(a:not(.branded-button), .banner-link):active) {
  text-decoration-color: currentColor;
}
.simple-banner :deep(:is(a:not(.branded-button), .banner-link):focus-visible) {
  border-radius: 2px;
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
}
</style>
