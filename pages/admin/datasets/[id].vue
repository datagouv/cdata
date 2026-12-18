<template>
  <div>
    <AdminBreadcrumb v-if="dataset">
      <BreadcrumbItem
        v-if="dataset.owner"
        :to="me.id === dataset.owner.id ? `/admin/me/datasets` : `/admin/users/${dataset.owner.id}/datasets`"
      >
        {{ t('Jeux de données') }}
      </BreadcrumbItem>
      <BreadcrumbItem
        v-else-if="dataset.organization"
        :to="`/admin/organizations/${dataset.organization.id}/datasets`"
      >
        {{ t('Jeux de données') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ dataset.title }}
      </BreadcrumbItem>
    </AdminBreadcrumb>

    <div v-if="dataset">
      <div class="mb-5">
        <div class="flex flex-wrap items-center justify-between mb-3 gap-x-4 gap-y-2">
          <h1 class="flex-none w-full md:flex-1 font-extrabold text-gray-title text-2xl !mb-0">
            {{ dataset.title }}
          </h1>
          <BrandedButton
            :href="dataset.page"
            new-tab
            color="secondary"
            size="xs"
            :icon="RiEyeLine"
          >
            {{ t('Voir la page publique') }}
          </BrandedButton>
        </div>

        <div class="text-sm text-mentionGrey space-y-1.5">
          <p class="space-x-1">
            <span>{{ $t('Statut') }}:</span>
            <DatasetBadge
              size="xs"
              :dataset
            />
          </p>
          <div class="space-x-1 flex items-center">
            <RiPriceTag3Line class="inline size-3" />
            <span>{{ $t('Métadonnées:') }}</span>
            <Tooltip>
              <QualityScore
                class="w-32"
                :score="dataset.quality.score"
              />
              <template #tooltip>
                <DatasetQualityTooltipContent :quality="dataset.quality" />
              </template>
            </Tooltip>
          </div>
          <div class="space-x-1">
            <RiBarChartBoxLine class="inline size-3" />
            <span>{{ $t('Statistiques:') }}</span>
            <span class="space-x-2">
              <Tooltip class="inline">
                <span class="space-x-0.5 text-sm">
                  <RiEyeLine class="inline size-3.5" />
                  <span>{{ summarize(dataset.metrics.views ?? 0) }}</span>
                </span>
                <template #tooltip>
                  {{ $t('Vues') }}
                </template>
              </Tooltip>
              <Tooltip class="inline">
                <span class="space-x-0.5 text-sm">
                  <RiDownloadLine class="inline size-3.5" />
                  <span>{{ summarize(dataset.metrics.resources_downloads ?? 0) }}</span>
                </span>
                <template #tooltip>
                  {{ $t('Téléchargements') }}
                </template>
              </Tooltip>
              <Tooltip class="inline">
                <span class="space-x-0.5 text-sm">
                  <RiLineChartLine class="inline size-3.5" />
                  <span>{{ summarize(dataset.metrics.reuses) }}</span>
                </span>
                <template #tooltip>
                  {{ $t('Réutilisations') }}
                </template>
              </Tooltip>
              <Tooltip class="inline">
                <span class="space-x-0.5 text-sm">
                  <RiStarLine class="inline size-3.5" />
                  <span>{{ summarize(dataset.metrics.followers) }}</span>
                </span>
                <template #tooltip>
                  {{ $t('Abonnés') }}
                </template>
              </Tooltip>
            </span>
          </div>
          <p
            v-if="creation || dataset.created_at"
            class="space-x-1"
          >
            <RiUserLine class="inline size-3" />
            <template v-if="creation">
              <span>{{ $t('Créé par :') }}</span>
              <span class="inline-flex items-center">
                <ActivityActor
                  class="fr-ml-1v"
                  :actor="creation.actor"
                />
              </span>
              <span class="text-gray-low">&middot;</span>
              <FormattedDate
                class="text-gray-medium"
                :date="creation.created_at"
              />
            </template>
            <!-- Datasets older than the activity log, or harvested ones, have no creation
                 activity to name an author by: the date is all there is to say. -->
            <template v-else>
              <span>{{ $t('Créé le :') }}</span>
              <FormattedDate
                class="text-gray-medium"
                :date="dataset.created_at"
              />
            </template>
          </p>
          <p
            v-if="lastModification && lastModification.key !== 'dataset:created'"
            class="space-x-1"
          >
            <RiCalendarLine class="inline size-3" />
            <span>{{ $t('Dernière modification :') }}</span>
            <span class="inline-flex items-center">
              <ActivityActor
                class="fr-ml-1v"
                :actor="lastModification.actor"
              />
            </span>
            <span class="text-gray-low">&middot;</span>
            <FormattedDate
              class="text-gray-medium"
              :date="lastModification.created_at"
            />
          </p>
        </div>
      </div>

      <TabLinks
        class="mb-5"
        :links="[
          { href: getDatasetAdminUrl(dataset), label: t('Métadonnées') },
          { href: `${getDatasetAdminUrl(dataset)}/files`, label: t('Fichiers') },
          { href: `${getDatasetAdminUrl(dataset)}/discussions`, label: t('Discussions') },
          { href: `${getDatasetAdminUrl(dataset)}/activities`, label: t('Activités'), show: dataset.permissions.edit },
          { href: `${getDatasetAdminUrl(dataset)}/geopf`, label: t('Synchronisation cartes.gouv.fr'), show: config.public.geopfEnabled && dataset.permissions.edit_resources && hasEligibleGeopfResource },
        ]"
      />

      <NuxtPage
        :page-key="pageKey"
        :dataset
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ActivityActor, BrandedButton, DatasetQualityTooltipContent, QualityScore, summarize, FormattedDate, Tooltip, DatasetBadge, MODIFICATION_ACTIVITY_KEYS } from '@datagouv/components-next'
import type { Activity, DatasetV2WithFullObject } from '@datagouv/components-next'
import { RiBarChartBoxLine, RiCalendarLine, RiDownloadLine, RiEyeLine, RiLineChartLine, RiPriceTag3Line, RiStarLine, RiUserLine } from '@remixicon/vue'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import TabLinks from '~/components/TabLinks.vue'
import { geopfEligibilityRefreshKey } from '~/components/Datasets/geopfEligibilityRefreshKey'
import type { PaginatedArray } from '~/types/types'
import { geopfDatasetStatusKey, geopfDatasetStatusUrl, type GeopfDatasetStatus } from '~/utils/geopf'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { keepScrollWithinPage } from '~/utils/scroll'

definePageMeta({
  scrollToTop: keepScrollWithinPage,
})

const { t } = useTranslation()
const me = useMe()
const config = useRuntimeConfig()

const route = useRoute()
const url = computed(() => `/api/2/datasets/${route.params.id}/`)
const { data: dataset } = await useAPI<DatasetV2WithFullObject>(url, {
  showErrorPage: true,
  headers: {
    'X-Get-Datasets-Full-Objects': 'True',
  },
})
// Following or discussing the dataset leaves it as it was: only its edits tell who last
// touched it. The creation is asked for on its own, being the oldest activity there is.
const { data: modifications } = await useAPI<PaginatedArray<Activity>>('/api/1/activity/', {
  params: {
    related_to: route.params.id,
    key: MODIFICATION_ACTIVITY_KEYS,
    sort: '-created_at',
    page_size: 1,
  },
})
const { data: creations } = await useAPI<PaginatedArray<Activity>>('/api/1/activity/', {
  params: {
    related_to: route.params.id,
    key: 'dataset:created',
    page_size: 1,
  },
})
const lastModification = computed(() => modifications.value?.data[0] ?? null)
const creation = computed(() => creations.value?.data[0] ?? null)

// Drives the geopf tab's visibility. Shares its useAsyncData key with GeopfSyncPage.
const canFetchGeopfStatus = Boolean(config.public.geopfEnabled && dataset.value?.permissions.edit_resources)
const { data: geopfDatasetStatus, refresh: refreshGeopfDatasetStatus } = canFetchGeopfStatus
  ? await useAPI<GeopfDatasetStatus>(
      computed(() => geopfDatasetStatusUrl(String(route.params.id))),
      { key: geopfDatasetStatusKey(String(route.params.id)) },
    )
  : { data: ref(null), refresh: async () => {} }
const hasEligibleGeopfResource = computed(() => Boolean(geopfDatasetStatus.value && (geopfDatasetStatus.value.pushable.length || geopfDatasetStatus.value.offerings.length)))

// The Files tab calls this after any resource change, so a newly-uploaded eligibile
// resource makes the tab appear without a full page reload.
provide(geopfEligibilityRefreshKey, () => refreshGeopfDatasetStatus())

// Stable reference: NuxtPage compares page-key by reference, so an inline function for pageKey
// would re-trigger the loading indicator whenever `dataset` changes and this re-renders.
function pageKey(route: RouteLocationNormalizedLoaded) {
  return route.fullPath
}
</script>
