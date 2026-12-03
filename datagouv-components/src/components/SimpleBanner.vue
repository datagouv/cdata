<template>
  <div class="simple-banner-container">
    <div
      class="simple-banner"
      :class="{
        'simple-banner--bar': variant === 'bar',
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
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, type Component } from 'vue'
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine, RiLockLine } from '@remixicon/vue'
import { bannerDisabledKey, insideBannerKey } from './bannerContext'

// The banner tones are the status tones of `Badge`, with the same colours.
// `primary` invites to do something useful; `pink` is reserved for restricted access.
type SimpleBannerTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'pink'
// Former names, still accepted: `primary-frame` is now `primary`, `gray` is now `neutral`.
type DeprecatedSimpleBannerType = 'primary-frame' | 'gray'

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
  /** @deprecated The banner adapts its spacing to the width it is given: this prop has no effect. */
  // Kept so that projects still passing it keep compiling.
  // eslint-disable-next-line vue/no-unused-properties
  size?: 'sm' | 'md'
  // `outline`: no surface, a border only, for a quieter message.
  appearance?: 'filled' | 'outline'
}>(), {
  title: undefined,
  label: undefined,
  icon: undefined,
  variant: 'card',
  size: undefined,
  appearance: 'filled',
})

provide(insideBannerKey, true)
provide(bannerDisabledKey, ref(false))

const deprecatedTypes: Record<DeprecatedSimpleBannerType, SimpleBannerTone> = {
  'primary-frame': 'primary',
  'gray': 'neutral',
}
const tone = computed<SimpleBannerTone>(() => deprecatedTypes[props.type as DeprecatedSimpleBannerType] ?? props.type)

const icons: Record<SimpleBannerTone, Component> = {
  neutral: RiInformationLine,
  primary: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
  pink: RiLockLine,
}
const resolvedIcon = computed(() => props.icon === undefined ? icons[tone.value] : props.icon)
</script>

<style scoped src="./banner.css"></style>

<style scoped>
/* The banner adapts to the width it is given, not to the screen: the same banner is
   roomy in a page and compact in a sidebar, a modal, under a form field or on a phone. */
.simple-banner-container {
  width: 100%;
  container: banner / inline-size;
}
.simple-banner {
  display: flex;
  align-items: flex-start;
  gap: calc(var(--spacing) * 3);
}
/* The same weight as a title: one bold for the lead-in of a banner. */
.simple-banner__label {
  font-weight: var(--font-weight-bold);
}
.simple-banner__action {
  margin-inline-start: calc(var(--spacing) * 2);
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
/* Narrow banner: tighter spacing; a bar keeps its text left-aligned once it wraps. */
@container banner (max-width: 420px) {
  .simple-banner {
    gap: calc(var(--spacing) * 2);
    padding: calc(var(--spacing) * 3);
  }
  .simple-banner--bar {
    justify-content: flex-start;
    padding: calc(var(--spacing) * 2) calc(var(--spacing) * 3);
  }
  /* The action takes its own line rather than starting a wrapped line with a gap. */
  .simple-banner__action {
    display: block;
    margin: var(--spacing) 0 0;
  }
}
</style>
