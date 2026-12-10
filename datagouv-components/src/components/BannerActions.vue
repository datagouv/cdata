<template>
  <!-- On the right, the actions never take more than 40 % of the banner: a long label wraps
       rather than squeezing the text into a thin column. Under the text, buttons take the
       whole width of the banner, under the icon too, one per line. -->
  <div
    :role="labelledby ? 'group' : undefined"
    :aria-labelledby="labelledby"
    class="flex gap-2 min-w-0 box-border"
    :class="below
      ? 'flex-col items-stretch justify-self-stretch max-w-full [&_.branded-button]:w-full'
      : 'flex-wrap items-center justify-end justify-self-end max-w-[40cqi] @max-[560px]/banner:flex-col @max-[560px]/banner:items-stretch @max-[560px]/banner:justify-self-stretch @max-[560px]/banner:max-w-full @max-[560px]/banner:[&_.branded-button]:w-full'"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { provide, toRef } from 'vue'
import { bannerDisabledKey, insideBannerKey } from './bannerContext'

const props = defineProps<{
  below: boolean
  disabled: boolean
  // The id of the banner title, which names the group of actions
  labelledby?: string
}>()

// Only the actions get the banner context: a button elsewhere in the banner keeps its own style.
provide(insideBannerKey, true)
provide(bannerDisabledKey, toRef(props, 'disabled'))
</script>
