<template>
  <div class="banner-action-container">
    <div
      class="group banner-action"
      :data-banner-action-type="type"
    >
      <component
        :is="icon"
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
import { computed, provide, type InjectionKey } from 'vue'
import { RiAlertLine, RiErrorWarningLine, RiInformationLine } from '@remixicon/vue'

export const bannerActionTypeKey = Symbol() as InjectionKey<'primary' | 'danger' | 'warning'>
</script>

<script setup lang="ts">
const props = defineProps<{
  type: 'primary' | 'danger' | 'warning'
  // Optional so the title can be a slot, for instance to make it the toggle of a
  // disclosure whose panel lives in the banner
  title?: string
}>()

provide(bannerActionTypeKey, props.type)

const icon = computed(() => ({
  primary: RiInformationLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
}[props.type]))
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
  grid-template-areas: "icon content actions";
  grid-template-columns: calc(var(--spacing) * 4) minmax(0, 1fr) auto;
  align-items: center;
  column-gap: calc(var(--spacing) * 3);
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
.banner-action[data-banner-action-type="warning"] {
  --banner-action-accent: var(--color-new-warning);
  --banner-action-surface: var(--color-new-warning-light);
}
.banner-action[data-banner-action-type="danger"] {
  --banner-action-accent: var(--color-new-error);
  --banner-action-surface: var(--color-new-error-light);
}
.banner-action__icon {
  grid-area: icon;
  align-self: start;
  display: block;
  width: calc(var(--spacing) * 4);
  height: calc(var(--spacing) * 4);
  /* Centre the 16px icon on the first line of text. */
  margin-top: calc((1lh - var(--spacing) * 4) / 2);
}
.banner-action__content {
  grid-area: content;
  align-self: center;
  min-width: 0;
  overflow-wrap: anywhere;
}
.banner-action__title {
  margin: 0;
  font-weight: var(--font-weight-bold);
}
.banner-action__description {
  margin-top: var(--spacing);
}
.banner-action__actions {
  grid-area: actions;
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
.banner-action :deep(a:not(.branded-button)),
.banner-action :deep(a:not(.branded-button):visited) {
  --underline-img: none;
  background-image: none;
  color: color-mix(in oklab, var(--banner-action-accent), black 30%) !important;
  font-weight: var(--font-weight-medium);
  text-decoration: underline;
  text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
}
@media (hover: hover) {
  .banner-action :deep(a:not(.branded-button):hover) {
    text-decoration-color: currentColor;
  }
}
.banner-action :deep(a:not(.branded-button):focus-visible) {
  border-radius: 2px;
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
}
@container (max-width: 420px) {
  .banner-action {
    grid-template-areas:
      "icon content"
      ". actions";
    grid-template-columns: calc(var(--spacing) * 4) minmax(0, 1fr);
  }
  .banner-action__actions {
    justify-self: start;
    justify-content: flex-start;
  }
}
</style>
