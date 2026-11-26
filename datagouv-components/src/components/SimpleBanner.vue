<template>
  <div
    class="simple-banner"
    :class="{
      'simple-banner--bar': variant === 'bar',
      'simple-banner--sm': size === 'sm',
      'simple-banner--outline': appearance === 'outline',
    }"
    :data-tone="tone"
  >
    <component
      :is="resolvedIcon"
      v-if="resolvedIcon"
      class="simple-banner__icon"
      aria-hidden="true"
      focusable="false"
    />
    <div class="simple-banner__content">
      <template v-if="title || $slots.title">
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
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, type Component } from 'vue'
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine } from '@remixicon/vue'
import { bannerDisabledKey, insideBannerKey } from './bannerContext'

// The banner tones are the status tones of `Badge`, with the same colours.
// `primary` is kept for compatibility: information uses `neutral`.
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

provide(insideBannerKey, true)
provide(bannerDisabledKey, ref(false))

const deprecatedTypes: Record<DeprecatedSimpleBannerType, SimpleBannerTone> = {
  'primary-frame': 'primary',
  'gray': 'neutral',
  'pink': 'neutral',
}
const tone = computed<SimpleBannerTone>(() => deprecatedTypes[props.type as DeprecatedSimpleBannerType] ?? props.type)

const icons: Record<SimpleBannerTone, Component> = {
  neutral: RiInformationLine,
  primary: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
}
const resolvedIcon = computed(() => props.icon === undefined ? icons[tone.value] : props.icon)
</script>

<style scoped src="./banner.css"></style>

<style scoped>
.simple-banner {
  display: flex;
  align-items: flex-start;
  gap: calc(var(--spacing) * 3);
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
  gap: calc(var(--spacing) * 2);
}
/* Outline: no surface, a stronger border. */
.simple-banner--outline {
  border-color: color-mix(in oklab, var(--banner-accent) 35%, transparent);
  background: transparent;
}
/* Bar: spans its container, content centred, a bottom border only. */
.simple-banner--bar {
  justify-content: center;
  padding: calc(var(--spacing) * 2.5) calc(var(--spacing) * 4);
  border-width: 0 0 1px;
  border-radius: 0;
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
</style>
