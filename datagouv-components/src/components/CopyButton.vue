<script setup lang="ts">
import { RiCheckLine, RiFileCopyLine } from '@remixicon/vue'
import { computed, onBeforeUnmount, ref, useAttrs, useSlots } from 'vue'
import { toast } from 'vue-sonner'
import { useTranslation } from '../composables/useTranslation'
import Tooltip from './Tooltip.vue'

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
  /** @deprecated use `variant="icon"`, which drops the bordered box of this option. */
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
const attrs = useAttrs()
const { t } = useTranslation()

// The caller's classes (margins, `hidden md:inline-flex`, opacity…) lay out the component as a
// whole, on its root; the other attributes (`aria-*`, `data-*`) describe the button.
const buttonAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'class')))

const resolvedVariant = computed<CopyButtonVariant>(() => {
  if (props.variant) return props.variant
  if (props.hideLabel || props.iconOnly) return 'icon'
  return slots.default ? 'inline' : 'reveal'
})

// `reveal` and `label` keep their label in the button text (hidden visually for `reveal`), and
// `inline` keeps it next to the value, for screen readers only: the visible text stays in the
// accessible name. Only `icon` has no text to name it.
const hasTextLabel = computed(() => resolvedVariant.value !== 'icon')
const hasTooltip = computed(() => resolvedVariant.value === 'icon' && props.tooltip)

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
    class="copy-button relative flex-none align-middle"
    :class="[{ 'max-w-full min-w-0': resolvedVariant === 'inline' }, attrs.class]"
    :data-copied="copied"
  >
    <component
      :is="hasTooltip ? Tooltip : 'span'"
      v-bind="hasTooltip ? { as: 'span' } : {}"
      class="inline-flex max-w-full min-w-0"
    >
      <button
        v-bind="buttonAttrs"
        type="button"
        class="group/copy inline-flex items-center justify-center gap-1.5 max-w-full m-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus disabled:cursor-default disabled:opacity-56 [&_svg]:size-4 [&_svg]:flex-none"
        :class="buttonClasses"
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
          :class="resolvedVariant === 'inline' ? 'sr-only' : resolvedVariant === 'reveal' && revealClasses"
        >{{ copied ? copiedLabel : label }}</span>
      </button>
      <template #tooltip>
        {{ copied ? copiedLabel : label }}
      </template>
    </component>
    <span
      class="sr-only"
      role="status"
    >{{ copied ? copiedLabel : '' }}</span>
  </span>
</template>

<style scoped>
/* Not a utility class: the utilities are `!important`, so the caller's `hidden` or
   `md:inline-flex` would compete with it, and the last one in the stylesheet would win. */
.copy-button {
  display: inline-flex;
}
</style>
