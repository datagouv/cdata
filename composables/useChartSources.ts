import type { Chart, DatasetV2, Resource } from '@datagouv/components-next'

export type ChartSource = {
  resource: Resource
  dataset: DatasetV2 | null
}

/**
 * The resources a chart reads, each with its dataset: the dataset card and the update date
 * of the data come from there. A chart stores only resource ids.
 */
export function useChartSources(chart: Ref<Chart | null | undefined>) {
  const { $api } = useNuxtApp()

  const resourceIds = computed(() => [...new Set((chart.value?.series ?? []).map(s => s.resource_id).filter(Boolean))])

  return useAsyncData(
    () => `chart-sources-${resourceIds.value.join(',')}`,
    async () => {
      const settled = await Promise.allSettled(resourceIds.value.map(async (id) => {
        const { resource, dataset_id } = await $api<{ resource: Resource, dataset_id: string | null }>(`/api/2/datasets/resources/${id}/`)
        const dataset = dataset_id ? await $api<DatasetV2>(`/api/2/datasets/${dataset_id}/`).catch(() => null) : null
        return { resource, dataset } satisfies ChartSource
      }))
      return settled.filter(r => r.status === 'fulfilled').map(r => r.value)
    },
    { watch: [resourceIds], default: () => [] as Array<ChartSource> },
  )
}

/** The oldest update among the resources: a chart is only as fresh as its stalest series. */
export function oldestUpdate(sources: Array<ChartSource>): string | null {
  const dates = sources.map(s => s.resource.last_modified).filter(Boolean).sort()
  return dates[0] ?? null
}
