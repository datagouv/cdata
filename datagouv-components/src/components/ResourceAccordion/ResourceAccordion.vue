<template>
  <div
    class="border border-gray-default overflow-auto"
    :class="{ 'fr-pb-4v': open }"
  >
    <header
      :id="resourceHeaderId"
      class="fr-p-4v flex flex-wrap md:flex-nowrap gap-4 items-center justify-between relative"
    >
      <div>
        <div class="flex items-center fr-mb-1v">
          <h3
            :id="resourceTitleId"
            class="fr-m-0"
          >
            <button
              type="button"
              class="fr-p-0 flex items-baseline text-base text-left leading-tight font-normal"
              data-testid="expand-button"
              :aria-expanded="open"
              @click="toggle"
            >
              <ResourceIcon
                :resource
                class="size-3.5 mr-1"
              />
              <span
                v-if="open"
                class="font-bold text-left"
              ><component
                :is="config.textClamp"
                v-if="config && config.textClamp"
                :max-lines="2"
                :text="resource.title || t('Fichier sans nom')"
              /></span>
              <span
                v-else
              ><component
                :is="config.textClamp"
                v-if="config && config.textClamp"
                :max-lines="1"
                :text="resource.title || t('Fichier sans nom')"
              /></span>
              <span class="absolute inset-0 z-1" />
            </button>
          </h3>
          <CopyButton
            :label="t('Copier le lien')"
            :copied-label="t('Lien copié !')"
            :text="externalUrl"
            class="z-2"
          />
        </div>
        <div class="text-gray-medium subheaders-infos flex items-center gap-1">
          <SchemaBadge
            :resource
          />
          <RiSubtractLine
            v-if="resource.schema?.name || resource.schema?.url"
            aria-hidden="true"
            class="size-3 fill-gray-medium"
          />
          <TranslationT
            class="text-xs mb-0"
            keypath="Mis à jour {date}"
          >
            <template #date>
              <FormattedDate
                :date="lastUpdate"
                format="relative"
              />
            </template>
          </TranslationT>
          <RiSubtractLine
            aria-hidden="true"
            class="size-3 fill-gray-medium"
          />
          <template v-if="resource.format">
            <span class="text-xs mb-0">
              <span class="hidden sm:inline">{{ t("Format") }}</span>
              {{ resource.format.trim().toLowerCase() }}
              <span v-if="resourceFilesize">({{ filesize(resourceFilesize) }})</span>
            </span>
            <RiSubtractLine
              aria-hidden="true"
              class="size-3 fill-gray-medium"
            />
          </template>
          <span
            class="inline-flex items-center text-xs mb-0"
            :aria-label="t('{n} téléchargements', resource.metrics.views)"
          >
            <span class="fr-icon-download-line fr-icon--xs fr-mr-1v" />
            <span>{{ summarize(resource.metrics.views) }} <span class="hidden show-on-small">{{ t("téléchargements") }}</span></span>
          </span>
        </div>
        <p
          v-if="communityResource"
          class="fr-mb-0 fr-mt-1v fr-text--xs text-gray-medium"
        >
          {{ t('Par') }}
          <a
            v-if="communityResource.organization"
            class="fr-link fr-text--xs"
            :href="communityResource.organization.page"
          >
            <OrganizationNameWithCertificate :organization="communityResource.organization" />
          </a>
          <template v-else-if="owner">
            {{ owner }}
          </template>
        </p>
      </div>
      <div class="flex items-center buttons">
        <p
          v-if="isResourceUrl"
          class="fr-col-auto fr-ml-3v fr-m-0 z-2"
        >
          <BrandedButton
            :href="resource.latest"
            :title="t('Lien du fichier - ouvre une nouvelle fenêtre')"
            :aria-describedby="resourceTitleId"
            rel="ugc nofollow noopener"
            new-tab
            size="xs"
            color="secondary"
            external
            @click="trackEvent('Jeux de données', 'Télécharger un fichier', 'Bouton : télécharger un fichier')"
          >
            {{ t('Visiter') }}
          </BrandedButton>
        </p>
        <p
          v-else-if="ogcService"
          class="fr-col-auto fr-ml-3v fr-m-0 z-2"
        >
          <BrandedButton
            :id="resource.id + '-copy'"
            :data-clipboard-text="resource.url"
            :aria-describedby="resourceTitleId"
            color="secondary"
            size="xs"
            :icon="RiFileCopyLine"
          >
            {{ t('Copier le lien') }}
          </BrandedButton>
        </p>
        <p
          v-else
          class="fr-col-auto fr-ml-3v fr-m-0"
        >
          <BrandedButton
            :href="resource.latest"
            rel="ugc nofollow noopener"
            :title="downloadButtonTitle"
            :data-testid="`download-${resource.id}`"
            download
            class="relative matomo_download z-2"
            :icon="unavailable ? RiFileWarningLine : RiDownloadLine"
            size="xs"
            color="secondary"
            :aria-describedby="resourceTitleId"
            external
            @click="trackEvent('Jeux de données', 'Télécharger un fichier', 'Bouton : télécharger un fichier')"
          >
            {{ t('Télécharger') }}
          </BrandedButton>
        </p>
        <p
          v-if="canEdit"
          class="fr-col-auto fr-ml-3v fr-m-0 z-2"
        >
          <EditButton
            :dataset-id="dataset.id"
            :resource
            :disabled-reason="editDisabledReason"
            size="xs"
          />
        </p>
        <div
          class="fr-icon--sm fr-ml-4v"
          :class="{ 'fr-icon-arrow-up-s-line': open, 'fr-icon-arrow-down-s-line': !open }"
        />
      </div>
    </header>
    <section
      v-if="open"
      :id="resourceContentId"
      :aria-labelledby="resourceTitleId"
    >
      <TabGroup
        size="sm"
        :default-index="tabsOptions.findIndex(tab => tab.key === defaultTabKey)"
        @change="switchTab"
      >
        <div class="fr-pl-4v fr-pr-4v fr-pb-4v">
          <TabList style="max-width: 100%; overflow-y: auto;">
            <Tab
              v-for="tab in tabsOptions"
              :key="tab.key"
            >
              {{ tab.label }}
            </Tab>
          </TabList>
        </div>
        <TabPanels>
          <TabPanel
            v-for="tab in tabsOptions"
            :key="tab.key"
            class="px-4"
          >
            <div
              v-if="tab.key === 'map'"
              class="-mx-4 h-[600px]"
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
            <div v-if="tab.key === 'data'">
              <!-- A link resource points to an external page: offer the visit
                   instead of a data preview or an error message. -->
              <UrlPreview
                v-if="isResourceUrl"
                :resource="resource"
              />
              <JsonPreview
                v-else-if="resource.format && resource.format.toLowerCase() === 'json'"
                :resource="resource"
                :can-edit="canEdit"
              />
              <!-- Client only: pdfjs is browser-only, the `.client` suffix does nothing
                   outside Nuxt's auto-registered components. -->
              <ClientOnly v-else-if="resource.format && resource.format.toLowerCase() === 'pdf'">
                <PdfPreview
                  :resource="resource"
                  :can-edit="canEdit"
                />
                <template #fallback>
                  <PdfSkeleton />
                </template>
              </ClientOnly>
              <!-- Show XML viewer for XML files -->
              <XmlPreview
                v-else-if="resource.format && resource.format.toLowerCase() === 'xml'"
                :resource="resource"
                :can-edit="canEdit"
              />
              <ImagePreview
                v-else-if="isImagePreviewFormat(resource.format)"
                :resource="resource"
                :can-edit="canEdit"
              />
              <!-- Show Datafair embedded preview (koumoul) -->
              <DatafairPreview
                v-else-if="hasDatafairPreview"
                :resource="resource"
                :dataset="dataset"
              />
              <!-- Show Datafair embedded preview (koumoul) -->
              <OpenApiViewer
                v-else-if="hasOpenAPIPreview"
                :url="resource.extras['apidocUrl'] as string"
              />
              <!-- Show regular preview for other file types -->
              <Preview
                v-else-if="previewKind === 'tabular'"
                :resource="resource"
                :show-producer-cta="canEdit"
              />
              <PreviewError
                v-else
                :resource="resource"
                :error-type="previewErrorType"
                :show-producer-cta="canEdit"
              />
            </div>
            <div
              v-if="tab.key === 'description'"
            >
              <MarkdownViewer
                :content="resource.description || ''"
                :id-prefix="resource.id"
                size="sm"
              />
            </div>
            <div
              v-if="tab.key === 'data-structure'"
            >
              <DataStructure
                v-if="hasTabularData"
                :resource="resource"
              />
            </div>
            <div
              v-if="tab.key === 'metadata'"
            >
              <Metadata :resource />
            </div>
            <div
              v-if="tab.key === 'downloads'"
            >
              <Downloads
                :resource="resource"
                :dataset="dataset"
              />
            </div>
            <div
              v-if="tab.key === 'api'"
            >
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
                </div>
                <OpenApiViewer
                  :url="`${config.tabularApiUrl}/api/resources/${props.resource.id}/swagger/`"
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
import { ref, computed, defineAsyncComponent } from 'vue'
import { RiDownloadLine, RiFileCopyLine, RiFileWarningLine, RiSubtractLine } from '@remixicon/vue'
import OrganizationNameWithCertificate from '../OrganizationNameWithCertificate.vue'
import { filesize, summarize } from '../../functions/helpers'
import FormattedDate from '../FormattedDate.vue'
import TranslationT from '../TranslationT.vue'
import MarkdownViewer from '../MarkdownViewer.vue'
import type { CommunityResource, Resource } from '../../types/resources'
import type { Dataset, DatasetV2 } from '../../types/datasets'
import TabGroup from '../Tabs/TabGroup.vue'
import TabList from '../Tabs/TabList.vue'
import Tab from '../Tabs/Tab.vue'
import TabPanels from '../Tabs/TabPanels.vue'
import TabPanel from '../Tabs/TabPanel.vue'
import { trackEvent } from '../../functions/matomo'
import { TABULAR_API_DOC_URL } from '../../functions/tabularApi'
import CopyButton from '../CopyButton.vue'
import { useComponentsConfig } from '../../config'
import { getOwnerName } from '../../functions/owned'
import { getResourceFormatIcon, getResourceTitleId, getResourceFilesize, isCommunityResource, isGeopfSynced, isImagePreviewFormat, resolveResourceExternalUrl } from '../../functions/resources'
import ClientOnly from '../ClientOnly.vue'
import AppLink from '../AppLink.vue'
import PreviewError from './PreviewError.vue'
import PdfSkeleton from './PdfSkeleton.vue'
import UrlPreview from './UrlPreview.vue'
import BrandedButton from '../BrandedButton.vue'
import { useTranslation } from '../../composables/useTranslation'
import { useResourceCapabilities } from '../../composables/useResourceCapabilities'
import Metadata from './Metadata.vue'
import SchemaBadge from './SchemaBadge.vue'
import ResourceIcon from './ResourceIcon.vue'
import EditButton from './EditButton.vue'
import DataStructure from './DataStructure.vue'
import Downloads from './Downloads.vue'
import Preview from './Preview.vue'
import OpenApiViewer from '../OpenApiViewer/OpenApiViewer.vue'

const props = withDefaults(defineProps<{
  dataset: Dataset | DatasetV2
  expandedOnMount?: boolean
  resource: Resource | CommunityResource
  canEdit?: boolean
  // Overrides the "Copier le lien" target.
  resourceExternalUrl?: (resource: Resource | CommunityResource) => string
}>(), {
  expandedOnMount: false,
  canEdit: false,
})

const config = useComponentsConfig()

const MapContainer = defineAsyncComponent(() => import('./MapContainer.client.vue'))
const Pmtiles = defineAsyncComponent(() => import('./Pmtiles.client.vue'))
const JsonPreview = defineAsyncComponent(() => import('./JsonPreview.client.vue'))
const PdfPreview = defineAsyncComponent(() => import('./PdfPreview.client.vue'))
const XmlPreview = defineAsyncComponent(() => import('./XmlPreview.client.vue'))
const ImagePreview = defineAsyncComponent(() => import('./ImagePreview.client.vue'))
const DatafairPreview = defineAsyncComponent(() => import('./Datafair.client.vue'))

const { t } = useTranslation()

// Same source of truth as the fullscreen explorer, so the two views cannot
// drift apart on capabilities (pmtiles, OGC, previews…). Only the accordion-
// specific `downloads` tab is added below, on top of the shared list.
const {
  previewKind,
  previewErrorType,
  apiErrorType,
  hasTabularData,
  hasPmtiles,
  hasPmtilesError,
  pmtilesError,
  hasDatafairPreview,
  hasOpenAPIPreview,
  ogcService,
  ogcWms,
  isResourceUrl,
  tabsOptions: sharedTabsOptions,
  defaultTabKey,
} = useResourceCapabilities(() => props.resource, () => props.dataset)

// The fullscreen explorer has a dedicated downloads surface; here the accordion
// keeps its own tab, placed just before the (optional) API tab.
const tabsOptions = computed(() => {
  const options = [...sharedTabsOptions.value]
  const apiIndex = options.findIndex(tab => tab.key === 'api')
  const index = apiIndex === -1 ? options.length : apiIndex
  options.splice(index, 0, { key: 'downloads', label: t('Téléchargements') })
  return options
})

const editDisabledReason = computed(() => {
  return isGeopfSynced(props.resource) ? t('Vous ne pouvez pas modifier cette ressource car elle est synchronisée avec cartes.gouv.fr') : null
})

const format = computed(() => getResourceFormatIcon(props.resource.format) ? props.resource.format : t('Fichier'))

const open = ref(props.expandedOnMount)
const toggle = () => {
  open.value = !open.value

  if (open.value) {
    trackEvent('Open resource', props.resource.id)
  }
  else {
    trackEvent('Close resource', props.resource.id)
  }
}

const switchTab = (index: number) => {
  const option = tabsOptions.value[index]
  if (!option) {
    return
  }
  trackEvent('View resource tab', props.resource.id, option.label)

  if (option.key === 'data') {
    trackEvent('Show preview', props.resource.id)
  }
  if (option.key === 'data-structure') {
    trackEvent('Show data structure', props.resource.id)
  }
}

const communityResource = computed(() => isCommunityResource(props.resource) ? props.resource : null)
const owner = computed(() => communityResource.value ? getOwnerName(communityResource.value) : null)

const lastUpdate = props.resource.last_modified
const availabilityChecked = props.resource.extras && 'check:available' in props.resource.extras
const resourceFilesize = computed(() => getResourceFilesize(props.resource))

const unavailable = availabilityChecked && props.resource.extras['check:available'] === false
const downloadButtonTitle = unavailable ? t(`Le robot de {certifier} n'a pas pu accéder à ce fichier - Télécharger le fichier en {format}`, { certifier: config.name, format: format.value }) : t(`Télécharger le fichier en {format}`, { format: format.value })

const externalUrl = computed(() => resolveResourceExternalUrl(props.dataset, props.resource, props.resourceExternalUrl))

const resourceContentId = 'resource-' + props.resource.id
const resourceHeaderId = 'resource-' + props.resource.id + '-header'
const resourceTitleId = getResourceTitleId(props.resource)
</script>

<style scoped>
.fr-link--no-after::after {
  display: none !important;
}

header:hover {
  background-color: #f6f6f6;
}

/**
If we do not put z-index, the header is fully clickable except for the DSFR icons (bad because one of the icons is the chevron up/down). It may be due to the usage of ::before to add the icon in the markup or the `mask-image`. We need to put a `z-2` on all elements that we want to be clickable over the header.
*/
.z-1 {
  z-index: 1;
}
.z-2 {
  z-index: 2;
}

.z-3 {
  z-index: 3;
}

article {
  container-type: inline-size;
}

@container (max-width: 600px) {
  article header.flex {
    flex-direction: column;
    align-items: start;
    justify-content: start;
  }
  article header .buttons {
    margin-top: 1.25rem;
    margin-left: auto !important;
  }
/*
  If we want to put subheaders info in column on mobile…
  article header .subheaders-infos {
    display: flex;
    flex-direction: column
  }
  article header .subheaders-infos .hidden.show-on-small {
    display: inline !important;
  }
 */

  /* article .fr-pl-4v fr-pr-4v {
    padding: 0.75rem !important;
  } */
}
</style>
