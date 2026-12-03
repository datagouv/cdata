<script setup lang="ts">
import { RiCheckLine, RiFileCopyLine } from '@remixicon/vue'
import { computed, onBeforeUnmount, ref, useSlots } from 'vue'
import { toast } from 'vue-sonner'
import { useTranslation } from '../composables/useTranslation'

defineOptions({ inheritAttrs: false })

/**
 * - `reveal` : icon whose label appears on hover and focus, its space kept (default, as on main).
 * - `label` : icon followed by its label, always visible.
 * - `icon` : icon alone, its label shown in a tooltip on hover and focus.
 * - `inline` : the value itself (default slot) is the button, the icon appears on hover and focus.
 */
export type CopyButtonVariant = 'reveal' | 'label' | 'icon' | 'inline'

const props = withDefaults(defineProps<{
  text: string
  label: string
  copiedLabel: string
  variant?: CopyButtonVariant
  // `sm`: no padding, for an icon placed inside a line of text.
  size?: 'md' | 'sm'
  // Only for the `icon` variant: set to false when the label is already visible nearby.
  tooltip?: boolean
  /** @deprecated use `variant="icon"`: icon in a bordered box. */
  hideLabel?: boolean
  /** @deprecated use `variant="icon"`. */
  iconOnly?: boolean
  // Label before the icon, for the `label` variant.
  reverse?: boolean
}>(), {
  variant: undefined,
  size: 'md',
  tooltip: true,
  hideLabel: false,
  iconOnly: false,
  reverse: false,
})

const slots = useSlots()
const { t } = useTranslation()

const resolvedVariant = computed<CopyButtonVariant>(() => {
  if (props.variant) return props.variant
  if (props.hideLabel || props.iconOnly) return 'icon'
  return slots.default ? 'inline' : 'reveal'
})

// `reveal` and `label` keep their label in the button text (hidden visually for `reveal`).
const hasTextLabel = computed(() => resolvedVariant.value === 'reveal' || resolvedVariant.value === 'label')

const copied = ref(false)
const COPY_FEEDBACK_DURATION_MS = 2000
let timeout: ReturnType<typeof setTimeout> | undefined

onBeforeUnmount(() => clearTimeout(timeout))

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    copied.value = true
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      copied.value = false
    }, COPY_FEEDBACK_DURATION_MS)
  }
  catch {
    copied.value = false
    toast.error(t('Impossible de copier dans le presse-papier'))
  }
}

// `inline`: the value is the button, in the technical font, blue on hover.
const buttonClasses = computed(() => {
  if (resolvedVariant.value === 'inline') {
    return 'max-w-full min-w-0 min-h-4.5 p-0 border-0 bg-transparent text-gray-title font-mono text-technical font-normal hover:text-new-primary'
  }
  return [
    'border rounded font-marianne text-sm font-medium not-disabled:hover:bg-gray-some not-disabled:hover:text-gray-title',
    props.size === 'sm' ? 'min-w-4 min-h-4.5 p-0' : 'min-h-8 px-2 py-1.5',
    props.hideLabel ? 'border-gray-default bg-white' : 'border-transparent bg-transparent',
    copied.value ? 'text-new-success' : 'text-gray-secondary',
    { 'flex-row-reverse': props.reverse },
  ]
})

// Icon swap between "copy" and "copied".
const hiddenIconClasses = 'opacity-0 blur-[2px] scale-25'
// Shown on hover, keyboard focus and after copying: the label of `reveal` (its space is kept so nothing
// moves) and the icon of `inline`.
const revealClasses = computed(() => copied.value
  ? ''
  : 'opacity-0 group-hover/copy:opacity-100 group-focus-visible/copy:opacity-100 transition-opacity duration-150 ease-in-out motion-reduce:transition-none')
</script>

<template>
  <span
    class="relative inline-flex flex-none align-middle"
    :class="{ 'max-w-full min-w-0': resolvedVariant === 'inline' }"
  >
    <button
      v-bind="$attrs"
      type="button"
      class="group/copy inline-flex items-center justify-center gap-1.5 m-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus disabled:cursor-default disabled:opacity-56 [&_svg]:size-4 [&_svg]:flex-none"
      :class="buttonClasses"
      :data-copied="copied"
      :aria-label="hasTextLabel ? undefined : (copied ? copiedLabel : label)"
      @click="copy"
    >
      <span
        v-if="resolvedVariant === 'inline'"
        class="block min-w-0 truncate"
      ><slot /></span>
      <span
        class="relative inline-grid leading-0 *:[grid-area:1/1] *:transition-[opacity,filter,scale] *:duration-150 *:ease-in-out motion-reduce:*:transition-none"
        :class="resolvedVariant === 'inline' && revealClasses"
        aria-hidden="true"
      >
        <RiFileCopyLine
          :class="copied && hiddenIconClasses"
          focusable="false"
        />
        <RiCheckLine
          :class="!copied && hiddenIconClasses"
          focusable="false"
        />
      </span>
      <span
        v-if="hasTextLabel"
        :class="resolvedVariant === 'reveal' && revealClasses"
      >{{ copied ? copiedLabel : label }}</span>
      <span
        v-else-if="resolvedVariant === 'icon' && tooltip"
        class="absolute z-10 top-full right-0 w-max max-w-[min(22rem,calc(100vw-2rem))] mt-2 p-3 border border-gray-default rounded bg-white shadow-[0_4px_12px_rgb(0_0_0/12%)] text-gray-title font-normal wrap-anywhere group-hover/copy:block group-focus-visible/copy:block"
        :class="copied ? 'block' : 'hidden'"
        aria-hidden="true"
      >{{ copied ? copiedLabel : label }}</span>
    </button>
    <span
      class="sr-only"
      role="status"
    >{{ copied ? copiedLabel : '' }}</span>
  </span>
</template>
