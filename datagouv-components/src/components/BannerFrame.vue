<template>
  <!-- The banner adapts to the width it is given, not to the screen: the same banner is roomy
       in a page and compact in a sidebar, a modal, under a form field or on a phone. -->
  <div class="@container/banner w-full">
    <div
      class="grid items-center gap-x-4 gap-y-3 box-border w-full text-sm/normal @max-[420px]/banner:gap-y-2"
      :class="[shapeClasses.root, surfaceClasses, $slots.actions && !actionsBelow ? 'grid-cols-[minmax(0,1fr)_auto] @max-[560px]/banner:grid-cols-1' : 'grid-cols-1']"
    >
      <!-- The icon sits in the same block as the text, so it follows the first line of the
           text however the block is aligned with the actions -->
      <div
        class="flex items-start gap-3 min-w-0 @max-[420px]/banner:gap-2"
        :class="shapeClasses.body"
      >
        <!-- Centred on the first line of text, then aligned optically (see `ICON_OFFSETS`) -->
        <component
          :is="resolvedIcon"
          v-if="resolvedIcon"
          class="size-4 flex-none mt-[calc((1lh-1rem)/2)]"
          :class="iconOffset"
          aria-hidden="true"
          focusable="false"
        />
        <div
          class="min-w-0 wrap-anywhere"
          :class="[shapeClasses.content, TEXT_CLASSES, LINK_CLASSES]"
        >
          <div
            v-if="$slots.title"
            :id="titleId"
            class="font-bold"
          >
            <slot name="title" />
          </div>
          <!-- Links stand out by their weight, except in the title, which is already bold.
               `empty:hidden`: a slot whose content is a false `v-if` still exists, and its
               empty block would push the title up. -->
          <div
            v-if="$slots.default"
            class="banner-link:font-medium empty:hidden"
            :class="{ 'mt-1': $slots.title }"
          >
            <slot />
          </div>
        </div>
      </div>
      <BannerActions
        v-if="$slots.actions"
        :below="actionsBelow"
        :disabled
        :labelledby="$slots.title ? titleId : undefined"
      >
        <slot name="actions" />
      </BannerActions>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useId, type Component } from 'vue'
import { RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine, RiLockLine } from '@remixicon/vue'
import type { BannerTone } from '../types/ui'
import BannerActions from './BannerActions.vue'

const props = withDefaults(defineProps<{
  type: BannerTone
  // Replaces the icon of the tone; `null` shows no icon.
  icon?: Component | null
  // `card` sits in the content; `bar` spans its container, with its content centred.
  shape: 'card' | 'bar'
  // `outline`: no surface, a stronger border, for a quieter message.
  appearance?: 'filled' | 'outline'
  // Grey whatever the tone, and the actions are disabled.
  disabled?: boolean
  // The actions under the text whatever the width.
  actionsBelow?: boolean
}>(), {
  icon: undefined,
  appearance: 'filled',
  disabled: false,
  actionsBelow: false,
})

const ICONS: Record<BannerTone, Component> = {
  neutral: RiInformationLine,
  primary: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
  pink: RiLockLine,
}
const resolvedIcon = computed(() => props.icon === undefined ? ICONS[props.type] : props.icon)

// The title names the actions: a button labelled « Configurer » is announced with what it configures
const titleId = useId()

// The line box centre sits above the visual centre of mostly lowercase text, so an icon goes
// down by 0.09em to look centred on the first line. An icon whose weight is elsewhere gets its
// own offset here, whatever the tone it shows on: the warning triangle, heavy at the bottom,
// already looks centred.
const DEFAULT_ICON_OFFSET = 'translate-y-[0.09em]'
const ICON_OFFSETS = new Map<Component, string>([
  [RiAlertLine, ''],
])
const iconOffset = computed(() => resolvedIcon.value ? ICON_OFFSETS.get(resolvedIcon.value) ?? DEFAULT_ICON_OFFSET : '')

// The colours of the `Badge` tones: the tone colour for the text, its light colour for the
// surface, and the tone colour at 20 % for the border. Neutral, the most frequent, and pink sit
// on white.
const FILLED: Record<BannerTone, string> = {
  neutral: 'text-gray-plain bg-white border-gray-plain/20',
  primary: 'text-new-info bg-new-info-light border-new-info/20',
  success: 'text-new-success bg-new-success-light border-new-success/20',
  warning: 'text-new-warning bg-new-warning-light border-new-warning/20',
  danger: 'text-new-error bg-new-error-light border-new-error/20',
  pink: 'text-pink bg-white border-pink/20',
}
const OUTLINE: Record<BannerTone, string> = {
  neutral: 'text-gray-plain border-gray-plain/35',
  primary: 'text-new-info border-new-info/35',
  success: 'text-new-success border-new-success/35',
  warning: 'text-new-warning border-new-warning/35',
  danger: 'text-new-error border-new-error/35',
  pink: 'text-pink border-pink/35',
}
const DISABLED = 'text-gray-medium bg-gray-lower border-gray-medium/20'

const surfaceClasses = computed(() => {
  if (props.disabled) return DISABLED
  return props.appearance === 'outline' ? OUTLINE[props.type] : FILLED[props.type]
})

const SHAPES = {
  card: {
    root: 'rounded-md border p-4 @max-[420px]/banner:p-3',
    body: '',
    content: 'flex-1',
  },
  // A bottom border only; once its text wraps, it is left-aligned
  bar: {
    root: 'border-b px-4 py-2.5 @max-[420px]/banner:px-3 @max-[420px]/banner:py-2',
    body: 'justify-center @max-[420px]/banner:justify-start',
    content: 'flex-initial',
  },
}
const shapeClasses = computed(() => SHAPES[props.shape])

// DSFR gives paragraphs and lists their own size and margins: keep the size of the banner and
// only space consecutive paragraphs. A table keeps whole words; when it scrolls sideways (the
// DSFR `.fr-table` wrapper makes it its own scroll container), its right edge fades while some
// of it is hidden.
const TEXT_CLASSES = '[&_p]:m-0 [&_p]:text-[length:inherit] [&_p]:leading-[inherit] [&_p+p]:mt-2 [&_ul]:m-0 [&_ul:not(.list-none)]:pl-5 [&_li]:p-0 [&_table]:wrap-normal [&_table]:animate-banner-table-fade [&_table]:[animation-timeline:scroll(self_inline)]'

// Links keep the colour of the text, with a lighter underline that darkens on hover. Buttons
// with `.banner-link` look the same, and fade while their action is running (disabled).
const LINK_CLASSES = 'banner-link:p-0 banner-link:border-0 banner-link:bg-none banner-link:bg-transparent banner-link:[font-family:inherit] banner-link:[font-size:inherit] banner-link:[line-height:inherit] banner-link:cursor-pointer banner-link:disabled:cursor-wait banner-link:disabled:opacity-60 banner-link:text-inherit banner-link:underline banner-link:decoration-current/40 banner-link:decoration-1 banner-link:underline-offset-5 banner-link:[--underline-img:none] banner-link:hover:decoration-current banner-link:active:decoration-current banner-link:focus-visible:rounded-[2px] banner-link:focus-visible:outline-2 banner-link:focus-visible:outline-offset-2 banner-link:focus-visible:outline-new-focus'
</script>
