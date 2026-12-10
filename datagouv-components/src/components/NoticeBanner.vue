<template>
  <BannerFrame
    :type
    :icon
    shape="bar"
  >
    <slot />
    <!-- Never cut in two: it moves whole to the next line, and a space rather than a margin
         separates it from the text, so that it starts at the left edge of the text once wrapped.
         Its own line in a narrow bar. -->
    <template v-if="$slots.action">
      {{ ' ' }}
    </template>
    <span
      v-if="$slots.action"
      class="inline-block @max-[420px]/banner:block @max-[420px]/banner:mt-1"
    >
      <slot name="action" />
    </span>
  </BannerFrame>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { BannerTone } from '../types/ui'
import BannerFrame from './BannerFrame.vue'

// The full-width notice at the top of what it concerns: the whole site, or a whole preview,
// like the « bandeau d'information importante » of the DSFR. Its action is a link.
withDefaults(defineProps<{
  type: BannerTone
  // Replaces the icon of the tone; `null` shows no icon.
  icon?: Component | null
}>(), {
  icon: undefined,
})
</script>
