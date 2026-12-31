<template>
  <div :class="[edgeToEdgeClass(frame), frame.fullscreen ? 'flex min-h-0 flex-1 flex-col' : '']">
    <!-- Client only: rows landing during hydration would end up in the skeleton -->
    <ClientOnly>
      <Suspense :timeout="200">
        <TabularExplorer
          v-model:global-search="globalSearch"
          :resource-id="resource.id"
          :sync-url="frame.fullscreen"
          :resource
        >
          <TabularToolbar class="shrink-0 border-b border-gray-default p-2" />
          <TabularActiveFilters
            with-clear
            class="shrink-0 border-b border-gray-default p-2"
          />
          <TabularTable
            :fill="frame.fullscreen"
            class="max-md:pt-2"
          />
          <TabularMobileFilters />
        </TabularExplorer>
        <template #fallback>
          <TabularSkeleton :fill="frame.fullscreen" />
        </template>
      </Suspense>
      <template #fallback>
        <TabularSkeleton :fill="frame.fullscreen" />
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import ClientOnly from '../ClientOnly.vue'
import TabularActiveFilters from '../TabularExplorer/TabularActiveFilters.vue'
import TabularExplorer from '../TabularExplorer/TabularExplorer.vue'
import TabularMobileFilters from '../TabularExplorer/TabularMobileFilters.vue'
import TabularSkeleton from '../TabularExplorer/TabularSkeleton.vue'
import TabularTable from '../TabularExplorer/TabularTable.vue'
import TabularToolbar from '../TabularExplorer/TabularToolbar.vue'
import { edgeToEdgeClass, useResourceViewFrame } from '../../composables/useResourceViewFrame'
import type { Resource } from '../../types/resources'

defineProps<{
  resource: Resource
}>()

// Fullscreen, the explorer owns the page and its URL: the table fills it, and its
// filters can live in the URL. Inline, the URL belongs to the dataset page.
const frame = useResourceViewFrame()

const globalSearch = defineModel<string>('globalSearch', { required: true })
</script>
