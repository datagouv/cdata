<template>
  <BannerFrame
    :type
    :icon
    :disabled
    :actions-below
    shape="card"
  >
    <template
      v-if="title || $slots.title"
      #title
    >
      <slot name="title">
        {{ title }}
      </slot>
    </template>
    <template
      v-if="$slots.default"
      #default
    >
      <slot />
    </template>
    <template
      v-if="$slots.button"
      #actions
    >
      <slot name="button" />
    </template>
  </BannerFrame>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { BannerTone } from '../types/ui'
import BannerFrame from './BannerFrame.vue'

// An action: a bold title that says the state or the action, a text that says the consequence,
// and one button, a compact secondary tinted with the colour of the banner.
withDefaults(defineProps<{
  type: BannerTone
  // Optional so the title can be a slot, for instance to make it the toggle of a
  // disclosure whose panel lives in the banner
  title?: string
  // Replaces the icon of the tone; `null` shows no icon.
  icon?: Component | null
  // The action is not available for now: the banner turns grey and disables its buttons.
  disabled?: boolean
  // Puts the button under the text whatever the width, for a banner whose text is long
  // or holds a table.
  actionsBelow?: boolean
}>(), {
  title: undefined,
  icon: undefined,
  disabled: false,
  actionsBelow: false,
})
</script>
