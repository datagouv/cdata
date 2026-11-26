<template>
  <div class="banner-action-container">
    <div
      class="group banner-action"
      :class="{ 'banner-action--with-actions': $slots.button }"
      :data-banner-action-type="type"
      :data-disabled="disabled || undefined"
      :aria-disabled="disabled || undefined"
    >
      <!-- The icon sits in the same block as the text, so it follows the first line
           of the text however the block is aligned with the actions -->
      <div class="banner-action__body">
        <component
          :is="resolvedIcon"
          v-if="resolvedIcon"
          class="banner-action__icon"
          aria-hidden="true"
          focusable="false"
        />
        <div class="banner-action__content">
          <div
            v-if="title || $slots.title"
            class="banner-action__title"
          >
            <slot name="title">
              {{ title }}
            </slot>
          </div>
          <div
            v-if="$slots.default"
            class="banner-action__description"
          >
            <slot />
          </div>
        </div>
      </div>
      <div
        v-if="$slots.button"
        class="banner-action__actions"
      >
        <slot name="button" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, provide, toRef, type Component, type InjectionKey } from 'vue'
import { RiAlertLine, RiErrorWarningLine, RiInformationLine } from '@remixicon/vue'
import { bannerDisabledKey, insideBannerKey } from './bannerContext'

export const bannerActionTypeKey = Symbol() as InjectionKey<'neutral' | 'primary' | 'danger' | 'warning'>
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  type: 'neutral' | 'primary' | 'danger' | 'warning'
  // Optional so the title can be a slot, for instance to make it the toggle of a
  // disclosure whose panel lives in the banner
  title?: string
  // Replaces the icon of the type; `null` shows no icon.
  icon?: Component | null
  // The action is not available for now: the banner turns grey and disables its buttons.
  disabled?: boolean
}>(), {
  title: undefined,
  icon: undefined,
  disabled: false,
})

provide(bannerActionTypeKey, props.type)
provide(insideBannerKey, true)
provide(bannerDisabledKey, toRef(props, 'disabled'))

const resolvedIcon = computed(() => props.icon === undefined
  ? {
      neutral: RiInformationLine,
      primary: RiInformationLine,
      warning: RiAlertLine,
      danger: RiErrorWarningLine,
    }[props.type]
  : props.icon)
</script>

<style scoped>
.banner-action-container {
  width: 100%;
  container-type: inline-size;
}
/* Same colours as `Badge` and `SimpleBanner`. */
.banner-action {
  --banner-action-accent: var(--color-new-info);
  --banner-action-surface: var(--color-new-info-light);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: calc(var(--spacing) * 4);
  row-gap: calc(var(--spacing) * 3);
  box-sizing: border-box;
  width: 100%;
  padding: calc(var(--spacing) * 4);
  border: 1px solid color-mix(in oklab, var(--banner-action-accent) 20%, transparent);
  border-radius: var(--radius-md);
  background: var(--banner-action-surface);
  color: var(--banner-action-accent);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}
.banner-action[data-banner-action-type="neutral"] {
  --banner-action-accent: var(--color-gray-plain);
  --banner-action-surface: var(--color-gray-lower);
}
.banner-action[data-banner-action-type="warning"] {
  --banner-action-accent: var(--color-new-warning);
  --banner-action-surface: var(--color-new-warning-light);
}
.banner-action[data-banner-action-type="danger"] {
  --banner-action-accent: var(--color-new-error);
  --banner-action-surface: var(--color-new-error-light);
}
/* Disabled: grey, whatever the type. */
.banner-action[data-disabled] {
  --banner-action-accent: var(--color-gray-medium);
  --banner-action-surface: var(--color-gray-lower);
}
/* With an action on the right, the right padding makes room for the padding of the
   tertiary button, so that its label sits as far from the edge as the text does. */
.banner-action--with-actions {
  padding-right: calc(var(--spacing) * 2);
}
.banner-action__body {
  display: flex;
  align-items: flex-start;
  gap: calc(var(--spacing) * 3);
  min-width: 0;
}
.banner-action[data-banner-action-type="warning"] .banner-action__icon {
  --banner-action-icon-offset: 0;
}
.banner-action__icon {
  flex: 0 0 calc(var(--spacing) * 4);
  display: block;
  width: calc(var(--spacing) * 4);
  height: calc(var(--spacing) * 4);
  /* Centre the 16px icon on the first line of text, then align it optically: the
     line box centre sits above the visual centre of mostly lowercase text, so round
     icons go down by 0.09em. The warning triangle, whose weight is at the bottom,
     already looks centred and keeps no offset. */
  margin-top: calc((1lh - var(--spacing) * 4) / 2);
  translate: 0 var(--banner-action-icon-offset, 0.09em);
}
.banner-action__content {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.banner-action__title {
  margin: 0;
  font-weight: var(--font-weight-bold);
}
/* A button starting a row under the text: its label, not its padding, lines up with the text. */
.banner-action__description :deep(.branded-button:first-child) {
  /* A visual shift: a negative margin would make the row too narrow for the label. */
  translate: calc(var(--spacing) * -2) 0;
}
.banner-action__title + .banner-action__description {
  margin-top: var(--spacing);
}
.banner-action__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: calc(var(--spacing) * 2);
  align-self: center;
  justify-self: end;
  min-width: 0;
  max-width: 100%;
}
/* Links: same treatment as in `SimpleBanner`, after Geist project banners. */
.banner-action :deep(:is(a:not(.branded-button), .banner-link)),
.banner-action :deep(a:not(.branded-button):visited) {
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
  .banner-action :deep(:is(a:not(.branded-button), .banner-link):hover) {
    text-decoration-color: currentColor;
  }
}
.banner-action :deep(:is(a:not(.branded-button), .banner-link):focus-visible) {
  border-radius: 2px;
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
}
/* Narrow banner: the actions go under the text, aligned with it rather than with the icon. */
@container (max-width: 420px) {
  .banner-action {
    grid-template-columns: minmax(0, 1fr);
  }
  .banner-action--with-actions {
    padding-right: calc(var(--spacing) * 4);
  }
  .banner-action__actions {
    justify-self: start;
    justify-content: flex-start;
    box-sizing: border-box;
    padding-left: calc(var(--spacing) * 7);
  }
  /* The label of a tertiary button, not its padding, lines up with the text. */
  .banner-action__actions :deep(.branded-button) {
    /* A visual shift: a negative margin would make the row too narrow for the label. */
    translate: calc(var(--spacing) * -2) 0;
  }
}
</style>
