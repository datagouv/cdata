<template>
  <div>
    <AdminBreadcrumb>
      <BreadcrumbItem>{{ t('Visualisations') }}</BreadcrumbItem>
    </AdminBreadcrumb>

    <h1 class="font-extrabold text-2xl text-gray-title mb-5">
      {{ t('Visualisations') }}
    </h1>

    <div class="flex flex-wrap gap-x-4 gap-y-2 items-end mb-4">
      <div class="w-full flex-none md:flex-1">
        <h2
          v-if="pageData"
          class="text-sm font-bold uppercase m-0"
        >
          {{ t('{n} visualisations | {n} visualisation | {n} visualisations', pageData.total) }}
        </h2>
      </div>
      <SelectGroup
        v-model="type"
        class="w-full md:w-auto md:min-w-56"
        :label="t('Type')"
        :options="typeOptions"
        hide-null-option
      />
    </div>

    <LoadingBlock
      v-slot="{ data: visualizationsPage }"
      :status
      :data="pageData"
    >
      <div v-if="visualizationsPage && visualizationsPage.total > 0">
        <div class="not-prose grid gap-4">
          <VisualizationCard
            v-for="visualization in visualizationsPage.data"
            :key="visualization.id"
            :visualization
            :visualization-url="`/admin/beta/visualizations/${visualization.id}`"
          >
            <p
              data-testid="visualization-type-label"
              class="mt-1 mb-0 text-xs text-gray-medium"
            >
              {{ visualizationTypeLabel(visualization, t) }}
            </p>
          </VisualizationCard>
        </div>
        <Pagination
          :page="page"
          :page-size="pageSize"
          :total-results="visualizationsPage.total"
          @change="(changedPage: number) => page = changedPage"
        />
      </div>
    </LoadingBlock>

    <div
      v-if="status != 'pending' && pageData && !pageData.total"
      class="flex flex-col items-center"
    >
      <img
        src="/illustrations/chart.svg"
        class="h-20"
        alt=""
      >
      <p class="fr-text--bold fr-my-3v">
        {{ type ? t('Aucune visualisation de ce type.') : t(`Il n'y a pas encore de visualisation sur le site`) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { LoadingBlock, Pagination, SelectGroup, VisualizationCard, visualizationTypeLabel, visualizationTypeOptions, type Visualization, type VisualizationClass } from '@datagouv/components-next'
import { useRouteQuery } from '@vueuse/router'
import { computed, ref, watch } from 'vue'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import type { PaginatedArray } from '~/types/types'

const { t } = useTranslation()

const page = ref(1)
const pageSize = ref(20)

const typeOptionsByClass = visualizationTypeOptions(t)

const typeOptions = [
  { label: t('Tous les types'), value: '' },
  ...typeOptionsByClass.map(option => ({ label: option.pluralLabel, value: option.class })),
]

function isKnownType(value: unknown): value is VisualizationClass {
  return typeOptionsByClass.some(option => option.class === value)
}

// udata answers 400 to a type it does not know: a hand-edited URL lists every type instead.
const type = useRouteQuery<string, VisualizationClass | ''>('type', '', {
  mode: 'push',
  transform: { get: value => isKnownType(value) ? value : '' },
})

watch(type, () => {
  page.value = 1
})

const params = computed(() => {
  return {
    page_size: pageSize.value,
    page: page.value,
    ...(type.value ? { type: type.value } : {}),
  }
})

const { data: pageData, status } = await useAPI<PaginatedArray<Visualization>>('/api/1/visualizations/', { lazy: true, query: params })
</script>
