<template>
  <!-- The help of a metadata label: the information icon and the label in one button, the panel
       (`toggletip` slot) giving a title, a short text and a link. The label keeps the text style of
       where it is (a list term, a section title). Content placed in the default slot (a score)
       goes under the label, inside the button, at full width. -->
  <Toggletip
    :styled-button="false"
    :button-class="`grid gap-1.5 rounded-sm p-1.5 -m-1.5 border-transparent -outline-offset-2 text-left text-inherit [font:inherit] [text-transform:inherit] transition-colors hover:bg-gray-some${slots.default ? ' w-full' : ''}`"
    :button-props="{ title: label, ...buttonProps }"
  >
    <span class="flex items-center gap-1">
      <RiInformationLine
        class="size-4 shrink-0"
        aria-hidden="true"
      />
      <span>{{ label }}</span>
    </span>
    <slot />
    <template #toggletip>
      <slot name="toggletip" />
    </template>
  </Toggletip>
</template>

<script setup lang="ts">
import { RiInformationLine } from '@remixicon/vue'
import { useSlots } from 'vue'
import Toggletip from './Toggletip.vue'

defineProps<{
  label: string
  buttonProps?: Record<string, string>
}>()

const slots = useSlots()
</script>
