<template>
  <!-- The search field of the explorer's toolbars (Données, Structure des données): what it
       searches is up to the caller, which may add a button after the input. -->
  <label class="flex h-8 w-full max-w-[220px] min-w-0 items-center gap-1 rounded border border-gray-default bg-gray-some px-2">
    <RiSearchLine
      class="size-3.5 shrink-0 text-gray-medium"
      aria-hidden="true"
    />
    <input
      v-model="model"
      type="search"
      class="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-gray-medium [&::-webkit-search-cancel-button]:appearance-none"
      :aria-label="label"
      :placeholder="label"
    >
    <slot />
  </label>
</template>

<script setup lang="ts">
import { RiSearchLine } from '@remixicon/vue'

defineProps<{
  label: string
}>()

const model = defineModel<string>({ required: true })
</script>
