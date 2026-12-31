<template>
  <DatasetCard
    v-if="dataset"
    class="mt-4"
    :dataset="dataset"
  />
</template>

<script setup lang="ts">
import { DatasetCard, isChart, isIndicator, type DatasetV2, type Resource, type Visualization } from '@datagouv/components-next'

const props = defineProps<{
  visualization: Visualization
}>()

const { $api } = useNuxtApp()

const dataset = ref<DatasetV2 | null>(null)

// A chart may draw several resources: the first one is its source, as in the chart editor.
onMounted(async () => {
  const { visualization } = props
  const resourceId = isIndicator(visualization)
    ? visualization.content.resource_id
    : isChart(visualization) ? visualization.content.series[0]?.resource_id : null
  if (!resourceId) return
  try {
    const { dataset_id } = await $api<{ resource: Resource, dataset_id: string }>(`/api/2/datasets/resources/${resourceId}/`)
    dataset.value = await $api<DatasetV2>(`/api/2/datasets/${dataset_id}/`)
  }
  catch (error) {
    // A resource deleted since, or a dataset the reader cannot see: the sources show the
    // description alone
    console.error(`Failed to fetch the source of the visualization ${visualization.id}:`, error)
  }
})
</script>
