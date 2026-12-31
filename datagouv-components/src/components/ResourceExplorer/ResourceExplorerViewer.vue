<template>
  <div :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''">
    <ResourceViewerHeader
      :dataset
      :resource
      :pagination
      :resource-to
      :explore-to="exploreTo"
      :resource-external-url="resourceExternalUrl"
      :fullscreen
    />

    <section :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''">
      <TabGroup
        size="sm"
        :default-index="defaultTabIndex"
        :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''"
        @change="switchTab"
      >
        <div class="flex shrink-0 items-center border-b border-gray-default p-2">
          <TabList class="max-w-full overflow-x-auto">
            <Tab
              v-for="tab in tabs"
              :key="tab.key"
            >
              {{ tab.label }}
            </Tab>
          </TabList>
        </div>
        <TabPanels :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''">
          <TabPanel
            v-for="tab in tabs"
            :key="tab.key"
            :class="[
              { 'p-4': tab.key !== 'data-structure' },
              fullscreen ? 'flex min-h-0 flex-1 flex-col' : '',
              { 'overflow-y-auto': fullscreen && !(tab.status === 'content' && ['data', 'map'].includes(tab.key)) },
            ]"
          >
            <component
              :is="tab.render.component"
              v-bind="tab.render.props"
            />
          </TabPanel>
        </TabPanels>
      </TabGroup>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TabGroup from '../Tabs/TabGroup.vue'
import TabList from '../Tabs/TabList.vue'
import Tab from '../Tabs/Tab.vue'
import TabPanels from '../Tabs/TabPanels.vue'
import TabPanel from '../Tabs/TabPanel.vue'
import ResourceViewerHeader from './ResourceViewerHeader.vue'
import { trackEvent } from '../../functions/matomo'
import { useResourceCapabilities } from '../../composables/useResourceCapabilities'
import { useResourceTabs } from '../../composables/useResourceTabs'
import { provideResourceViewFrame } from '../../composables/useResourceViewFrame'
import { provideTabularProfile } from '../../composables/useTabularProfile'
import type { RouteLocationRaw } from 'vue-router'
import type { Resource, ResourcePagination } from '../../types/resources'
import type { Dataset, DatasetV2 } from '../../types/datasets'

const props = withDefaults(defineProps<{
  dataset: Dataset | DatasetV2
  resource: Resource
  pagination: ResourcePagination
  resourceTo: (resource: Resource) => RouteLocationRaw
  // When provided (inline mode), shows an "Explorer" button next to the download
  // action that opens the fullscreen explorer on the current resource.
  exploreTo?: (resource: Resource) => string | RouteLocationRaw
  // Overrides the "Copier le lien" target.
  resourceExternalUrl?: (resource: Resource) => string
  // Fullscreen mode: make the viewer a flex column so the table fills down to the
  // bottom, and hide the inline download/visit/copy actions — they're shown in the
  // dataset context bar above. Inline mode (dataset page) shows them in the header.
  fullscreen?: boolean
  canEdit?: boolean
}>(), {
  fullscreen: false,
})

const route = useRoute()
const router = useRouter()

// Kept here as well as in the table: the viewer outlives the data tab, so the search
// survives a trip to another tab, and it resets with the resource since switching
// resource remounts the viewer.
const search = ref('')

const { hasTabularData } = useResourceCapabilities(() => props.resource, () => props.dataset)
provideResourceViewFrame(() => ({ layout: 'explorer', fullscreen: props.fullscreen, canEdit: props.canEdit }))

// The table, structure and metadata share the profile. Other files have no profile to fetch.
const tabularProfile = hasTabularData.value ? await provideTabularProfile(() => props.resource.id) : null

const { tabs, defaultTabKey } = useResourceTabs(() => props.resource, () => props.dataset, () => ({
  layout: 'explorer',
  profile: tabularProfile?.data.value?.profile,
  globalSearch: search.value,
  onGlobalSearchUpdate: (value: string) => {
    search.value = value
  },
}))

// The active tab lives in the URL so a shared link opens on the same one. Reading it at
// mount is enough: switching resource remounts the viewer.
const defaultTabIndex = computed(() => {
  let index = tabs.value.findIndex(option => option.key === route.query.tab)
  // Shared links used "data" for both file previews and tables.
  if (index === -1 && route.query.tab === 'data') {
    index = tabs.value.findIndex(option => option.key === 'preview')
  }
  return index === -1 ? tabs.value.findIndex(option => option.key === defaultTabKey.value) : index
})

const switchTab = (index: number) => {
  const option = tabs.value[index]
  if (!option) return
  // Drop `tab` for the default tab rather than writing it in the URL.
  const { tab: _, ...query } = route.query
  router.replace({ query: option.key === defaultTabKey.value ? query : { ...query, tab: option.key } })
  trackEvent('View resource tab', props.resource.id, option.label)
  if (option.key === 'preview' || option.key === 'data') {
    trackEvent('Show preview', props.resource.id)
  }
  if (option.key === 'data-structure') {
    trackEvent('Show data structure', props.resource.id)
  }
}
</script>
