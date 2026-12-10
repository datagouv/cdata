<template>
  <div class="flex flex-col items-center justify-center h-full py-24">
    <span class="grid size-14 place-items-center rounded-full bg-gray-lower text-new-gray-medium-clic">
      <component
        :is="icon"
        class="size-7"
        aria-hidden="true"
      />
    </span>
    <p class="text-new-gray-dark font-medium mb-0 mt-4">
      {{ title }}
    </p>
    <p class="text-new-gray-medium text-sm mt-1.5 text-center">
      {{ description }}
    </p>
    <div
      v-if="$slots.actions"
      class="mt-6"
    >
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  icon: Component
  title: string
  description: string
}>()
</script>
