<template>
  <div :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''">
    <!-- Header and tabs are the real ones: everything they show comes from the
         resource we already hold, so there is nothing to wait for. Only the preview
         body below is a placeholder. -->
    <ResourceViewerHeader
      :dataset
      :resource
      :resources
      :resource-to
      :explore-to="exploreTo"
      :resource-external-url="resourceExternalUrl"
      :replace
      :fullscreen
    />

    <!-- Inert copy of the viewer's tab row: same components, so the pills keep their
         exact size and labels, but nothing to select until the viewer resolves. -->
    <TabGroup
      size="sm"
      :default-index="tabs.findIndex(tab => tab.key === defaultTabKey)"
      aria-hidden="true"
      class="pointer-events-none"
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
    </TabGroup>

    <!-- Tabular preview: the same toolbar + table skeleton the data tab shows while
         TabularExplorer loads. Other previews fall back below. -->
    <TabularSkeleton
      v-if="defaultComponent === TabularTabView"
      :fill="fullscreen"
    />

    <!-- PDF preview: the same A4 skeleton the PdfPreview shows while pdfjs loads. -->
    <PdfSkeleton
      v-else-if="defaultComponent === PdfTabView"
      :fill="fullscreen"
    />

    <!-- Other non-tabular previews (JSON, map…) — a simple placeholder for now. -->
    <div
      v-else
      class="animate-pulse-placeholder p-4"
      :class="fullscreen ? 'min-h-0 flex-1' : ''"
      role="status"
      :aria-label="t('Chargement de l\'aperçu…')"
    >
      <div
        class="w-full rounded bg-gray-200"
        :class="fullscreen ? 'h-full' : 'h-96'"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PdfSkeleton from '../ResourceAccordion/PdfSkeleton.vue'
import TabularSkeleton from '../TabularExplorer/TabularSkeleton.vue'
import TabGroup from '../Tabs/TabGroup.vue'
import TabList from '../Tabs/TabList.vue'
import Tab from '../Tabs/Tab.vue'
import ResourceViewerHeader from './ResourceViewerHeader.vue'
import { useTranslation } from '../../composables/useTranslation'
import { useResourceTabs } from '../../composables/useResourceTabs'
import PdfTabView from '../ResourceAccordion/PdfTabView.vue'
import TabularTabView from './TabularTabView.vue'
import type { RouteLocationRaw } from 'vue-router'
import type { Resource } from '../../types/resources'
import type { Dataset, DatasetV2 } from '../../types/datasets'

const props = defineProps<{
  resource: Resource
  dataset: Dataset | DatasetV2
  resources?: Resource[]
  resourceTo?: (resource: Resource) => RouteLocationRaw
  exploreTo?: (resource: Resource) => string | RouteLocationRaw
  resourceExternalUrl?: (resource: Resource) => string
  replace?: boolean
  fullscreen?: boolean
}>()

const { t } = useTranslation()
// The same tabs as the viewer, so the skeleton always picks the shape of the tab the
// resolved viewer opens on.
const { tabs, defaultTabKey } = useResourceTabs(() => props.resource, () => props.dataset, () => ({
  layout: 'explorer',
}))
const defaultComponent = computed(() => tabs.value.find(tab => tab.key === defaultTabKey.value)?.render.component)
</script>
