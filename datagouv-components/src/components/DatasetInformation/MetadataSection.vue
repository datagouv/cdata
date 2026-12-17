<template>
  <section class="grid gap-6 py-8">
    <MetadataTitle :as="titleTag">
      <slot name="title">
        {{ title }}
      </slot>
    </MetadataTitle>
    <slot />
  </section>
</template>

<script setup lang="ts">
import type { TitleTag } from '../../types/ui'
import MetadataTitle from '../MetadataTitle.vue'

withDefaults(defineProps<{
  title: string
  titleTag?: TitleTag
}>(), {
  titleTag: 'h3',
})
</script>
