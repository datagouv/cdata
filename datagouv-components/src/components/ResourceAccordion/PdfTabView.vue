<template>
  <div :class="[edgeToEdgeClass(frame), frame.fullscreen ? 'flex min-h-0 flex-1 flex-col' : '']">
    <!-- Client only: pdfjs is browser-only, the `.client` suffix does nothing
         outside Nuxt's auto-registered components. -->
    <ClientOnly>
      <PdfPreview :resource />
      <template #fallback>
        <PdfSkeleton :fill="frame.fullscreen" />
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import ClientOnly from '../ClientOnly.vue'
import PdfSkeleton from './PdfSkeleton.vue'
import { edgeToEdgeClass, useResourceViewFrame } from '../../composables/useResourceViewFrame'
import type { Resource } from '../../types/resources'

const PdfPreview = defineAsyncComponent(() => import('./PdfPreview.client.vue'))

defineProps<{
  resource: Resource
}>()

const frame = useResourceViewFrame()
</script>
