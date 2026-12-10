<template>
  <BannerFrame
    :type
    :icon
    :appearance
    shape="card"
  >
    <slot />
  </BannerFrame>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { BannerTone } from '../types/ui'
import BannerFrame from './BannerFrame.vue'

// A message: plain text, one or two sentences, and a link at the end at most. A title and a
// button make an action: `BannerAction`.
withDefaults(defineProps<{
  type: BannerTone
  // Replaces the icon of the tone; `null` shows no icon.
  icon?: Component | null
  // `outline`: no surface, a border only, under a form field.
  appearance?: 'filled' | 'outline'
}>(), {
  icon: undefined,
  appearance: 'filled',
})
</script>
