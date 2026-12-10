<template>
  <section
    class="flex shrink-0 flex-col gap-4 border-b border-new-gray-light py-4 px-6 lg:flex-row lg:items-center lg:gap-5"
    :aria-labelledby="headingId"
  >
    <div class="min-w-0 lg:w-48 lg:shrink-0">
      <h2
        :id="headingId"
        class="mb-0 text-xs font-bold"
      >
        {{ $t('Source de données') }}
      </h2>
      <p class="mb-0 mt-0.5 text-[11px] leading-4 text-new-gray-medium">
        {{ assistantEnabled ? $t('Contexte commun à la prévisualisation et à l’assistant') : $t('Données de la prévisualisation') }}
      </p>
    </div>
    <fieldset
      class="m-0 flex min-w-0 flex-1 flex-col gap-4 lg:flex-row lg:items-center"
      :disabled="locked"
    >
      <div class="grid flex-1 gap-4 lg:grid-cols-3">
        <div class="min-w-0">
          <ProducerSelect
            v-model="producer"
            :label="$t('Avec qui souhaitez-vous publier ?')"
            :required="true"
            hide-no-organization-notice
            all
          />
        </div>
        <div
          v-if="producer"
          class="min-w-0"
        >
          <SearchableSelect
            v-model="dataset"
            :label="$t('Jeu de données')"
            :placeholder="$t('Recherchez un jeu de données...')"
            :display-value="(option: DatasetSuggest) => option.title"
            :get-option-id="(option: DatasetSuggest) => option.id"
            :multiple="false"
            :suggest="suggestDataset"
          />
        </div>
        <div
          v-if="dataset"
          class="min-w-0"
        >
          <label
            :for="resourceSelectId"
            class="fr-label"
          >{{ $t('Choix de la ressource') }}</label>
          <select
            :id="resourceSelectId"
            v-model="resourceId"
            class="w-full fr-select"
          >
            <option
              value=""
              disabled
            >
              {{ $t('Sélectionnez une ressource') }}
            </option>
            <option
              v-for="option in resources"
              :key="option.id"
              :value="option.id"
            >
              {{ option.title }}
            </option>
          </select>
        </div>
      </div>
      <p
        :id="statusId"
        class="mb-0 flex shrink-0 items-center gap-1.5 text-[10px]"
        :class="!loading && resourceId && columnCount === 0 ? 'text-new-warning' : 'text-new-gray-medium'"
        role="status"
        data-testid="source-status"
      >
        <template v-if="loading">
          <RiLoader4Line
            class="size-3 animate-spin"
            aria-hidden="true"
          />
          {{ $t('Chargement…') }}
        </template>
        <template v-else-if="resourceId && columnCount === 'failed'">
          <RiErrorWarningLine
            class="size-3"
            aria-hidden="true"
          />
          {{ $t('Colonnes indisponibles') }}
        </template>
        <template v-else-if="resourceId && columnCount === 0">
          <RiErrorWarningLine
            class="size-3"
            aria-hidden="true"
          />
          {{ $t('Aucune colonne disponible') }}
        </template>
        <template v-else-if="resourceId && typeof columnCount === 'number'">
          {{ $t('{n} colonnes disponibles | {n} colonne disponible | {n} colonnes disponibles', { n: columnCount }) }}
        </template>
        <template v-else>
          <RiInformationLine
            class="size-3"
            aria-hidden="true"
          />
          {{ $t('Source à sélectionner') }}
        </template>
      </p>
      <BrandedButton
        v-if="!loading && resourceId && columnCount === 'failed'"
        size="xs"
        color="secondary"
        class="shrink-0"
        @click="emit('retry')"
      >
        {{ $t('Réessayer') }}
      </BrandedButton>
    </fieldset>
  </section>
</template>

<script setup lang="ts">
import type { Owned, PaginatedArray, Resource } from '@datagouv/components-next'
import { BrandedButton, SearchableSelect, useHasTabularData } from '@datagouv/components-next'
import { computed, reactive, ref, useId, watch } from 'vue'
import { RiErrorWarningLine, RiInformationLine, RiLoader4Line } from '@remixicon/vue'
import ProducerSelect from '~/components/ProducerSelect.vue'
import type { DatasetSuggest } from '~/types/types'
import { isMeAdmin } from '~/utils/auth'

const producer = defineModel<Owned | null>('producer', { required: true })
const dataset = defineModel<DatasetSuggest | null>('dataset', { required: true })
const resourceId = defineModel<string>('resourceId', { required: true })
const resource = defineModel<Resource | null>('resource', { default: null })

const props = defineProps<{
  columnCount: number | 'failed' | null
  statusId?: string
  // While publishing: a new source would change the visualization being sent.
  locked?: boolean
}>()

const emit = defineEmits<{ retry: [] }>()

const runtimeConfig = useRuntimeConfig()
const hasTabularData = useHasTabularData()
const isAdmin = isMeAdmin()
const assistantEnabled = Boolean(runtimeConfig.public.assistantEnabled)
const headingId = useId()
const resourceSelectId = useId()

const $chartsApi = $fetch.create({
  baseURL: runtimeConfig.public.chartsApiBase as string,
  onRequest({ options }) {
    options.headers.set('Content-Type', 'application/json')
    options.headers.set('Accept', 'application/json')
  },
})

const savedResources = reactive<Record<string, Resource>>({})
const datasetResourceIds = ref<Array<string>>([])
const datasetLoading = ref(false)
const loading = computed(() => datasetLoading.value || (!!resourceId.value && props.columnCount === null))

// Listed even when no longer tabular, so that the select still names what the visualization reads.
const resources = computed(() => {
  const ids = datasetResourceIds.value.includes(resourceId.value) || !resourceId.value
    ? datasetResourceIds.value
    : [...datasetResourceIds.value, resourceId.value]
  return ids.map(id => savedResources[id]).filter(Boolean)
})

async function suggestDataset(q: string): Promise<Array<DatasetSuggest>> {
  const query: Record<string, string> = { q, size: '5' }
  if (!isAdmin && producer.value?.organization?.id) {
    query.organization = producer.value.organization.id
  }
  return await $chartsApi<Array<DatasetSuggest>>('/api/1/datasets/suggest/', { query })
}

watch(dataset, async (newDataset, oldDataset) => {
  // Opening a visualization sets its resource, then its dataset: only a change of dataset drops the resource.
  if (oldDataset) resourceId.value = ''
  datasetResourceIds.value = []
  datasetLoading.value = !!newDataset
  if (!newDataset) return
  try {
    const fetchedResources = await $chartsApi<PaginatedArray<Resource>>(`/api/2/datasets/${newDataset.id}/resources/`)
    if (dataset.value !== newDataset) return
    const tabular = fetchedResources.data.filter(resource => hasTabularData(resource))
    for (const resource of tabular) {
      savedResources[resource.id] = resource
    }
    datasetResourceIds.value = tabular.map(resource => resource.id)
  }
  catch (error) {
    console.error('Failed to fetch resources:', error)
  }
  finally {
    // A dataset left since must not end the loading of the current one.
    if (dataset.value === newDataset) datasetLoading.value = false
  }
}, { immediate: true })

watch(() => savedResources[resourceId.value] ?? null, (selected) => {
  resource.value = selected
})

watch(resourceId, async (id) => {
  if (!id || (savedResources[id] && dataset.value)) return
  try {
    const { resource, dataset_id } = await $chartsApi<{ resource: Resource, dataset_id: string }>(`/api/2/datasets/resources/${id}/`)
    savedResources[id] = resource
    if (dataset.value || !dataset_id) return
    const resourceDataset = await $chartsApi<DatasetSuggest>(`/api/2/datasets/${dataset_id}/`)
    if (resourceId.value === id && !dataset.value) dataset.value = resourceDataset
  }
  catch (error) {
    console.error(`Failed to fetch the resource ${id} or its dataset:`, error)
  }
}, { immediate: true })
</script>
