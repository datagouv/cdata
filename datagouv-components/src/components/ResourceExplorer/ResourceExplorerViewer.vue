<template>
  <div :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''">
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
              v-for="tab in tabsOptions"
              :key="tab.key"
            >
              {{ tab.label }}
            </Tab>
          </TabList>
        </div>
        <TabPanels :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''">
          <TabPanel
            v-for="tab in tabsOptions"
            :key="tab.key"
            :class="[tab.key === 'data' || tab.key === 'map' ? '' : 'p-4', fullscreen ? 'flex min-h-0 flex-1 flex-col' : '']"
          >
            <div
              v-if="tab.key === 'map'"
              :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : 'h-[600px]'"
            >
              <Pmtiles
                v-if="hasPmtiles"
                :resource="resource"
                :dataset="dataset"
              />
              <MapContainer
                v-else-if="ogcWms"
                :resource="resource"
              />
              <PreviewError
                v-else-if="hasPmtilesError"
                :resource="resource"
                error-type="map_generation"
                :detail="pmtilesError ?? undefined"
              />
            </div>
            <div
              v-if="tab.key === 'data'"
              :class="fullscreen ? 'flex min-h-0 flex-1 flex-col' : ''"
            >
              <!-- Client only: rows landing during hydration would end up in the skeleton -->
              <ClientOnly v-if="previewKind === 'tabular'">
                <Suspense :timeout="200">
                  <!-- Fullscreen, the explorer owns the page and its URL: the filters
                       can live there. Inline, the URL belongs to the dataset page. -->
                  <TabularExplorer
                    v-model:global-search="search"
                    :resource-id="resource.id"
                    :sync-url="fullscreen"
                    :resource
                  >
                    <TabularToolbar class="shrink-0 border-b border-gray-default p-2" />
                    <div class="hidden shrink-0 md:block">
                      <TabularActiveFilters
                        with-clear
                        class="border-b border-gray-default p-2"
                      />
                    </div>
                    <TabularTable :fill="fullscreen" />
                    <TabularMobileFilters />
                  </TabularExplorer>
                  <template #fallback>
                    <TabularSkeleton :fill="fullscreen" />
                  </template>
                </Suspense>
                <template #fallback>
                  <TabularSkeleton :fill="fullscreen" />
                </template>
              </ClientOnly>

              <!-- PDF is a full-bleed visual preview like the table and the map: it
                   owns its own reader backdrop, so it sits outside the padded wrapper.
                   Client only: pdfjs is browser-only, the `.client` suffix does nothing
                   outside Nuxt's auto-registered components. -->
              <ClientOnly v-else-if="previewKind === 'pdf'">
                <PdfPreview
                  :resource="resource"
                  :fill="fullscreen"
                  :can-edit="canEdit"
                />
                <template #fallback>
                  <PdfSkeleton :fill="fullscreen" />
                </template>
              </ClientOnly>

              <!-- Text previews stay padded inside the tab panel -->
              <div
                v-else
                class="p-4"
              >
                <UrlPreview
                  v-if="previewKind === 'url'"
                  :resource="resource"
                />
                <JsonPreview
                  v-else-if="previewKind === 'json'"
                  :resource="resource"
                  :can-edit="canEdit"
                />
                <XmlPreview
                  v-else-if="previewKind === 'xml'"
                  :resource="resource"
                  :can-edit="canEdit"
                />
                <ImagePreview
                  v-else-if="previewKind === 'image'"
                  :resource="resource"
                  :can-edit="canEdit"
                />
                <DatafairPreview
                  v-else-if="previewKind === 'datafair'"
                  :resource="resource"
                  :dataset="dataset"
                />
                <OpenApiViewer
                  v-else-if="previewKind === 'openapi'"
                  :url="resource.extras['apidocUrl'] as string"
                />
                <PreviewError
                  v-else
                  :resource="resource"
                  :error-type="previewErrorType"
                  :show-producer-cta="canEdit"
                />
              </div>
            </div>
            <div v-if="tab.key === 'description'">
              <MarkdownViewer
                :content="resource.description || ''"
                :id-prefix="resource.id"
                size="sm"
              />
            </div>
            <div v-if="tab.key === 'data-structure'">
              <ClientOnly v-if="hasTabularData">
                <DataStructure :resource="resource" />
                <template #fallback>
                  <PreviewLoader />
                </template>
              </ClientOnly>
            </div>
            <div v-if="tab.key === 'metadata'">
              <Metadata :resource />
            </div>
            <div v-if="tab.key === 'api'">
              <PreviewError
                v-if="apiErrorType"
                :resource="resource"
                :error-type="apiErrorType"
                :title="t('API indisponible.')"
                hide-cta
              />
              <template v-else>
                <div class="fr-mb-4w">
                  <TranslationT
                    tag="p"
                    keypath="L'{link} de {platform} permet d'interroger ce fichier sans le télécharger. L'API de ce fichier est générée automatiquement :"
                  >
                    <template #link>
                      <AppLink
                        :to="TABULAR_API_DOC_URL"
                        class="link"
                      >
                        {{ t("API tabulaire") }}
                      </AppLink>
                    </template>
                    <template #platform>
                      {{ config.name }}
                    </template>
                  </TranslationT>
                  <p>{{ t("- Si le fichier est modifié, l'API sera mise à jour et sa structure pourra changer.") }}</p>
                  <p>{{ t("- Si le fichier est supprimé, l'API sera également supprimée.") }}</p>
                  <p>{{ t("Pour des usages pérennes, prévoyez que cette API dépend directement du fichier source.") }}</p>
                  <p v-if="config.tabularApiUrl">
                    {{ t("L'URL de base de l'API tabulaire est {url}.", { url: config.tabularApiUrl }) }}
                  </p>
                </div>
                <OpenApiViewer
                  :url="`${config.tabularApiUrl}/api/resources/${resource.id}/swagger/`"
                />
              </template>
            </div>
          </TabPanel>
        </TabPanels>
      </TabGroup>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ClientOnly from '../ClientOnly.vue'
import AppLink from '../AppLink.vue'
import TranslationT from '../TranslationT.vue'
import PreviewError from '../ResourceAccordion/PreviewError.vue'
import PreviewLoader from '../ResourceAccordion/PreviewLoader.vue'
import PdfSkeleton from '../ResourceAccordion/PdfSkeleton.vue'
import UrlPreview from '../ResourceAccordion/UrlPreview.vue'
import MarkdownViewer from '../MarkdownViewer.vue'
import OpenApiViewer from '../OpenApiViewer/OpenApiViewer.vue'
import TabGroup from '../Tabs/TabGroup.vue'
import TabList from '../Tabs/TabList.vue'
import Tab from '../Tabs/Tab.vue'
import TabPanels from '../Tabs/TabPanels.vue'
import TabPanel from '../Tabs/TabPanel.vue'
import TabularActiveFilters from '../TabularExplorer/TabularActiveFilters.vue'
import TabularExplorer from '../TabularExplorer/TabularExplorer.vue'
import TabularToolbar from '../TabularExplorer/TabularToolbar.vue'
import TabularTable from '../TabularExplorer/TabularTable.vue'
import TabularMobileFilters from '../TabularExplorer/TabularMobileFilters.vue'
import TabularSkeleton from '../TabularExplorer/TabularSkeleton.vue'
import DataStructure from '../ResourceAccordion/DataStructure.vue'
import Metadata from '../ResourceAccordion/Metadata.vue'
import ResourceViewerHeader from './ResourceViewerHeader.vue'
import { trackEvent } from '../../functions/matomo'
import { TABULAR_API_DOC_URL } from '../../functions/tabularApi'
import { useComponentsConfig } from '../../config'
import { useTranslation } from '../../composables/useTranslation'
import { useResourceCapabilities } from '../../composables/useResourceCapabilities'
import { provideTabularProfile } from '../../composables/useTabularProfile'
import type { RouteLocationRaw } from 'vue-router'
import type { Resource } from '../../types/resources'
import type { Dataset, DatasetV2 } from '../../types/datasets'

const JsonPreview = defineAsyncComponent(() =>
  import('../ResourceAccordion/JsonPreview.client.vue'),
)
const PdfPreview = defineAsyncComponent(() =>
  import('../ResourceAccordion/PdfPreview.client.vue'),
)
const XmlPreview = defineAsyncComponent(() =>
  import('../ResourceAccordion/XmlPreview.client.vue'),
)
const ImagePreview = defineAsyncComponent(() =>
  import('../ResourceAccordion/ImagePreview.client.vue'),
)
const DatafairPreview = defineAsyncComponent(() =>
  import('../ResourceAccordion/Datafair.client.vue'),
)
const MapContainer = defineAsyncComponent(() =>
  import('../ResourceAccordion/MapContainer.client.vue'),
)
const Pmtiles = defineAsyncComponent(() =>
  import('../ResourceAccordion/Pmtiles.client.vue'),
)

const props = withDefaults(defineProps<{
  dataset: Dataset | DatasetV2
  resource: Resource
  resources?: Resource[]
  resourceTo: (resource: Resource) => RouteLocationRaw
  // When provided (inline mode), shows an "Explorer" button next to the download
  // action that opens the fullscreen explorer on the current resource.
  exploreTo?: (resource: Resource) => string | RouteLocationRaw
  // Overrides the "Copier le lien" target.
  resourceExternalUrl?: (resource: Resource) => string
  replace?: boolean
  // Fullscreen mode: make the viewer a flex column so the table fills down to the
  // bottom, and hide the inline download/visit/copy actions — they're shown in the
  // dataset context bar above. Inline mode (dataset page) shows them in the header.
  fullscreen?: boolean
  canEdit?: boolean
}>(), {
  fullscreen: false,
})

const { t } = useTranslation()
const config = useComponentsConfig()
const route = useRoute()
const router = useRouter()

const {
  previewKind,
  previewErrorType,
  apiErrorType,
  hasTabularData,
  hasPmtiles,
  hasPmtilesError,
  pmtilesError,
  ogcWms,
  tabsOptions,
  defaultTabKey,
} = useResourceCapabilities(() => props.resource, () => props.dataset)

// Share the tabular profile fetch between TabularExplorer and DataStructure tabs.
// Only tabular resources have one: asking for the profile of a PDF or an image is a
// request to the Tabular API that can only fail.
if (hasTabularData.value) {
  await provideTabularProfile(() => props.resource.id)
}

// Kept here as well as in the table: the viewer outlives the data tab, so the search
// survives a trip to another tab, and it resets with the resource since switching
// resource remounts the viewer.
const search = ref('')

// The active tab lives in the URL so a shared link opens on the same one. Reading it at
// mount is enough: switching resource remounts the viewer.
const defaultTabIndex = computed(() => {
  const index = tabsOptions.value.findIndex(option => option.key === route.query.tab)
  return index === -1 ? tabsOptions.value.findIndex(option => option.key === defaultTabKey.value) : index
})

const switchTab = (index: number) => {
  const option = tabsOptions.value[index]
  if (!option) return
  // Drop `tab` for the default tab rather than writing it in the URL.
  const { tab: _, ...query } = route.query
  router.replace({ query: option.key === defaultTabKey.value ? query : { ...query, tab: option.key } })
  trackEvent('View resource tab', props.resource.id, option.label)
  if (option.key === 'data') {
    trackEvent('Show preview', props.resource.id)
  }
  if (option.key === 'data-structure') {
    trackEvent('Show data structure', props.resource.id)
  }
}
</script>
