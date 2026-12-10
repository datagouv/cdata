<template>
  <div class="space-y-5">
    <section
      v-if="status === 'success' && pageData"
      class="mb-5"
    >
      <h2 class="text-sm font-bold uppercase m-0 text-gray-title">
        {{ $t('{n} jeu de données associé | {n} jeux de données associés', pageData.total) }}
      </h2>
      <div
        class="grid gap-5 mt-2"
        :class="{
          'lg:grid-cols-2': pageData.total > 1,
        }"
      >
        <DatasetCardLg
          v-for="dataset in pageData.data"
          :key="dataset.id"
          class="min-w-0"
          :dataset
          :show-description="pageData.total == 1"
        />
      </div>
      <div class="w-full mt-6 flex justify-center">
        <Pagination
          :page="page"
          :page-size="pageSize"
          :total-results="pageData.total"
          @change="(changedPage: number) => page = changedPage"
        />
      </div>
    </section>
    <DataserviceTechnicalSection :dataservice />
  </div>
</template>

<script setup lang="ts">
import { Pagination, type Dataservice, type DatasetV2 } from '@datagouv/components-next'
import DataserviceTechnicalSection from '~/components/Dataservices/DataserviceTechnicalSection.vue'
import type { PaginatedArray } from '~/types/types'

const props = defineProps<{ dataservice: Dataservice }>()

const pageSize = 6
const page = ref(1)

const query = computed(() => {
  return {
    dataservice: props.dataservice.id,
    page: page.value,
    page_size: pageSize,
  }
})

const { data: pageData, status } = await useAPI<PaginatedArray<DatasetV2>>('/api/2/datasets/', { query })
</script>
