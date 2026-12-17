<template>
  <Listbox
    v-model="model"
    :disabled
  >
    <div class="relative min-w-0">
      <ListboxLabel
        v-if="label"
        :class="hideLabel ? 'sr-only' : 'fr-label'"
      >
        {{ label }}
      </ListboxLabel>
      <div
        ref="floatingReference"
        class="relative w-full cursor-default overflow-hidden bg-white text-left sm:text-sm"
      >
        <ListboxButton :class="buttonClass">
          <slot name="button">
            <div class="w-full flex items-center justify-between gap-2">
              <!-- min-h-lh: an empty value keeps the button at its usual height. -->
              <div
                class="truncate min-h-lh"
                :class="{ 'text-new-disabled-text': isDisabled(model) }"
              >
                {{ displayValue(model) }}
              </div>
              <RiArrowDownSLine class="flex-none size-4 justify-self-end" />
            </div>
          </slot>
        </ListboxButton>
      </div>

      <ListboxOptions
        ref="popover"
        :style="floatingStyles"
        :class="[optionsWidthClass, { 'mt-1': !placement }]"
        class="z-10 absolute max-h-60 overflow-auto rounded-md bg-white text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm pl-0"
      >
        <ListboxOption
          v-for="option in options"
          :key="getOptionId(toValue(option))"
          v-slot="{ active, selected }"
          as="template"
          :value="option"
        >
          <li
            class="relative cursor-default select-none py-2 pr-4 list-none flex items-center gap-2 text-gray-900"
            :class="{
              'bg-gray-lower': active && !isDisabled(toValue(option)),
              'text-new-disabled-text': isDisabled(toValue(option)),
              'pl-2': selected,
              'pl-6': !selected,
            }"
          >
            <div class="flex items-center justify-center aspect-square">
              <RiCheckLine
                v-if="selected"
                class="size-4"
                :class="isDisabled(toValue(option)) ?' text-new-disabled-text' : 'text-new-primary'"
              />
            </div>
            <slot
              name="option"
              v-bind="{ option, active }"
            >
              {{ displayValue(option) }}
            </slot>
          </li>
        </ListboxOption>
      </ListboxOptions>
    </div>
  </Listbox>
</template>

<script setup lang="ts" generic="T extends string | number | object">
import { Listbox, ListboxButton, ListboxLabel, ListboxOption, ListboxOptions } from '@headlessui/vue'
import { useFloating, autoUpdate, autoPlacement, flip, offset, type Placement } from '@floating-ui/vue'
import { computed, toRef, toValue, useTemplateRef } from 'vue'
import { RiArrowDownSLine, RiCheckLine } from '@remixicon/vue'

const props = withDefaults(defineProps<{
  options?: Array<T>
  getOptionId?: (option: T) => string | number
  displayValue: (option: T | null) => string
  isDisabled?: (option: T | null) => boolean
  /** Visible label. The button is named by it and by the selected value. */
  label?: string
  hideLabel?: boolean
  disabled?: boolean
  /** Kept unless it lacks room, instead of the best of the bottom placements. */
  placement?: Placement
  buttonClass?: string
  optionsWidthClass?: string
}>(), {
  buttonClass: 'input shadow-input text-sm flex items-center gap-2',
  optionsWidthClass: 'min-w-80 w-full',
  getOptionId: (option: T): string | number => {
    if (typeof option === 'string') return option
    if (typeof option === 'number') return option
    if (typeof option === 'object' && 'id' in option) return option.id as string

    throw new Error('Please set getOptionId()')
  },
  isDisabled: (option: T | null): boolean => {
    if (option && typeof option === 'object' && 'disabled' in option) return option.disabled as boolean

    return false
  },
})

const model = defineModel<T | null>({ required: true })

const referenceRef = useTemplateRef('floatingReference')
const floatingRef = useTemplateRef<InstanceType<typeof ListboxOptions>>('popover')
const { floatingStyles } = useFloating(referenceRef, floatingRef, {
  placement: toRef(props, 'placement'),
  middleware: computed(() => props.placement
    ? [offset(4), flip()]
    : [autoPlacement({
        allowedPlacements: ['bottom-start', 'bottom', 'bottom-end'],
        crossAxis: true,
      })]),
  whileElementsMounted: autoUpdate,
})
</script>
