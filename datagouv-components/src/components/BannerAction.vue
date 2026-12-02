<template>
  <div class="banner-action-container">
    <div
      class="group banner-action"
      :class="{ 'banner-action--actions-below': actionsBelow }"
      :data-tone="type"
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
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine, RiLockLine } from '@remixicon/vue'
import { bannerDisabledKey, insideBannerKey } from './bannerContext'

// Same tones as `SimpleBanner`: `primary` invites to do something useful, `pink` is reserved
// for restricted access.
type BannerActionType = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'pink'

/** @deprecated No component reads it any more: use `insideBannerKey` and `bannerDisabledKey`. */
export const bannerActionTypeKey = Symbol() as InjectionKey<BannerActionType>
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  type: BannerActionType
  // Optional so the title can be a slot, for instance to make it the toggle of a
  // disclosure whose panel lives in the banner
  title?: string
  // Replaces the icon of the type; `null` shows no icon.
  icon?: Component | null
  // The action is not available for now: the banner turns grey and disables its buttons.
  disabled?: boolean
  // Puts the actions under the text whatever the width, for a banner whose text is long
  // or holds a table.
  actionsBelow?: boolean
}>(), {
  title: undefined,
  icon: undefined,
  disabled: false,
  actionsBelow: false,
})

provide(bannerActionTypeKey, props.type)
provide(insideBannerKey, true)
provide(bannerDisabledKey, toRef(props, 'disabled'))

const icons: Record<BannerActionType, Component> = {
  neutral: RiInformationLine,
  primary: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
  pink: RiLockLine,
}
const resolvedIcon = computed(() => props.icon === undefined ? icons[props.type] : props.icon)
</script>

<style scoped src="./banner.css"></style>

<style scoped>
/* The banner adapts to the width it is given, not to the screen: the same banner is
   roomy in a page and compact in a sidebar, a modal or on a phone. */
.banner-action-container {
  width: 100%;
  container: banner / inline-size;
}
.banner-action {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: calc(var(--spacing) * 4);
  row-gap: calc(var(--spacing) * 3);
}
/* Disabled: grey, whatever the type. */
.banner-action[data-disabled] {
  --banner-accent: var(--color-gray-medium);
  --banner-surface: var(--color-gray-lower);
}
.banner-action__body {
  display: flex;
  align-items: flex-start;
  gap: calc(var(--spacing) * 3);
  min-width: 0;
}
.banner-action__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: calc(var(--spacing) * 2);
  justify-self: end;
  min-width: 0;
  /* On the right, the actions never take more than 40 % of the banner: a long label wraps
     rather than squeezing the text into a thin column. */
  max-width: 40cqi;
}
/* Tertiary buttons on the right go into the padding by their own padding and border, so
   that their content sits as far from the edge as the text does on the left. */
.banner-action__actions :deep(.banner-button) {
  translate: calc(var(--btn-pe) + 1px) 0;
}
/* Actions under the text, asked for: the same layout as a narrow banner. */
.banner-action--actions-below {
  grid-template-columns: minmax(0, 1fr);
}
.banner-action--actions-below .banner-action__actions {
  flex-direction: column;
  align-items: stretch;
  justify-self: stretch;
  box-sizing: border-box;
  max-width: 100%;
}
.banner-action--actions-below .banner-action__actions :deep(.branded-button) {
  width: 100%;
  translate: none;
}
/* Below 560px the actions go under the text: the text shares the width with the actions,
   and would otherwise be squeezed into a thin column. Buttons then take the whole width of
   the banner, under the icon too, one per line. */
@container banner (max-width: 560px) {
  .banner-action {
    grid-template-columns: minmax(0, 1fr);
  }
  .banner-action__actions {
    flex-direction: column;
    align-items: stretch;
    justify-self: stretch;
    box-sizing: border-box;
    max-width: 100%;
  }
  .banner-action__actions :deep(.branded-button) {
    width: 100%;
    translate: none;
  }
}
/* Below 420px, the same tighter spacing as every banner (`SimpleBanner` included). */
@container banner (max-width: 420px) {
  .banner-action {
    padding: calc(var(--spacing) * 3);
    row-gap: calc(var(--spacing) * 2);
  }
  .banner-action__body {
    gap: calc(var(--spacing) * 2);
  }
}
</style>
