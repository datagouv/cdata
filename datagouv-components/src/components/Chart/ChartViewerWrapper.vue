<template>
  <div>
    <div class="relative">
      <LoadingBlock
        :status="blockStatus"
        :data="series"
      >
        <template #default="{ data }">
          <!-- Reloads keep the chart on screen; only a slow one veils it. -->
          <div
            :class="veiled ? 'opacity-50' : ''"
            class="transition-opacity motion-reduce:transition-none"
            :aria-busy="veiled || undefined"
            :data-testid="veiled ? 'chart-reloading' : undefined"
          >
            <ChartViewer
              ref="chartViewerRef"
              :chart="displayedChart"
              :series="data"
            />
          </div>
        </template>
        <template #loader>
          <ChartLoader />
        </template>
        <template #error>
          <div class="flex flex-col items-center gap-3 px-4 py-8 text-center text-gray-500">
            <p
              role="alert"
              class="m-0"
            >
              {{ errorMessage ?? t('Une erreur est survenue lors du chargement des données du graphique.') }}
            </p>
            <BrandedButton
              v-if="canRetry"
              color="tertiary"
              size="xs"
              :icon="RiRefreshLine"
              data-testid="chart-retry"
              @click="retry"
            >
              {{ t('Réessayer') }}
            </BrandedButton>
          </div>
        </template>
      </LoadingBlock>
      <!-- Out of LoadingBlock: a live region only announces what is added once it exists.
      A truncated chart gets a white veil over its whole area, so it is not read as the whole data. -->
      <div
        role="status"
        data-testid="chart-notes"
        class="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
        :class="truncated ? 'bg-white/85' : ''"
      >
        <p
          v-if="truncated"
          class="m-0 flex max-w-md items-start gap-2 text-sm font-medium text-new-gray-dark"
          data-testid="chart-truncation-warning"
        >
          <RiAlertLine
            class="size-4 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>{{ truncationWarning(displayedChart.content.x_axis.column_x, displayedChart.content.x_axis.sort_x_by, t) }}</span>
        </p>
      </div>
    </div>
    <div role="status">
      <p
        v-if="blockStatus === 'success' && failedSeriesLabels.length > 0"
        class="flex items-start gap-1.5 px-4 pb-3 mt-1 mb-0 text-xs text-gray-medium"
        data-testid="chart-series-error"
      >
        <RiErrorWarningLine
          class="size-4 shrink-0"
          aria-hidden="true"
        />
        <span>{{ seriesFailureNote }}</span>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, shallowRef } from 'vue'
import { RiAlertLine, RiErrorWarningLine, RiRefreshLine } from '@remixicon/vue'
import BrandedButton from '../BrandedButton.vue'
import ChartLoader from './ChartLoader.vue'
import ChartViewer from './ChartViewer.vue'
import LoadingBlock from '../../components/LoadingBlock.vue'
import { useComponentsConfig } from '../../config'
import { canRetryTabularError, fetchTabularData, tabularErrorMessage, useGetProfile, type FetchTabularDataOptions, type TabularDataResponse } from '../../functions/tabularApi'
import type { Chart, ChartForApi, ChartSeriesData, ColumnDefinition, ColumnsDefinition } from '../../types/visualizations'
import { useReloadVeil, type LoadStatus } from '../../composables/useReloadVeil'
import { useTranslation } from '../../composables/useTranslation'
import { until, watchDebounced } from '@vueuse/shared'
import { buildColumnsFromProfile, seriesNames } from '../../functions/charts'
import { CHART_PAGE_SIZE, chartDataKey, chartRequestSortDirection, groupsBeyondPage, requestedSeriesOf, seriesColumnX, truncationWarning } from '../../functions/chartData'
import { humanJoin } from '../../functions/helpers'

const props = defineProps<{
  chart: Chart | ChartForApi
}>()

const { t } = useTranslation()
const chartViewerRef = ref<InstanceType<typeof ChartViewer> | null>(null)

const config = useComponentsConfig()
const getProfile = useGetProfile()

const status = ref<LoadStatus>('idle')
const error = ref<Error | null>(null)
const errorMessage = computed(() => tabularErrorMessage(error.value, t))
const canRetry = computed(() => canRetryTabularError(error.value))

const { hasRendered, veiled } = useReloadVeil(status)
const blockStatus = computed(() => {
  if (status.value === 'error') return 'error'
  return hasRendered.value ? 'success' : 'pending'
})

const moreGroups = ref(false)
const failedSeriesLabels = ref<Array<string>>([])
const seriesFailureMessage = ref<string | null>(null)
const seriesFailureNote = computed(() => [
  t('La série {names} n’a pas pu être chargée. | Les séries {names} n’ont pas pu être chargées.', { names: humanJoin(failedSeriesLabels.value), count: failedSeriesLabels.value.length }),
  seriesFailureMessage.value,
].filter(Boolean).join(' '))

function resetNotes() {
  moreGroups.value = false
  failedSeriesLabels.value = []
  seriesFailureMessage.value = null
}

// The viewer gets a new chart only with its data: a new Y column or aggregate
// would otherwise be looked up in the previous rows and draw empty axes.
const loadedChart = shallowRef<Chart | ChartForApi>(props.chart)
const displayedChart = computed(() => chartDataKey(props.chart) === chartDataKey(loadedChart.value) ? props.chart : loadedChart.value)

// A save right after an edit would otherwise capture the previous chart, still shown
// while the debounced reload runs. A chart that fails or does not load in time gets
// no image.
const CAPTURE_TIMEOUT = 10_000
const showsRequestedChart = computed(() => status.value !== 'pending' && displayedChart.value === props.chart)
// The chart whose load failed: an error left by a previous chart, before the debounced
// reload of the new one starts, must not end the capture.
const failedChartKey = ref<string | null>(null)
const requestedChartFailed = computed(() => status.value === 'error' && failedChartKey.value === chartDataKey(props.chart))
const captureSettled = computed(() => showsRequestedChart.value || requestedChartFailed.value)
async function capture(): Promise<string | null> {
  await until(captureSettled).toBe(true, { timeout: CAPTURE_TIMEOUT })
  // A series that failed is left out: a thumbnail without it would replace the saved one.
  if (!showsRequestedChart.value || failedSeriesLabels.value.length > 0) return null
  await nextTick()
  return chartViewerRef.value?.capture() ?? null
}

defineExpose({ capture })

// With an X order the limit keeps the first values of the fetched extract,
// which are right; a Y order ranks only that extract, so it still warns.
const truncated = computed(() => {
  if (blockStatus.value !== 'success') return false
  const { limit, sort_x_by } = displayedChart.value.content.x_axis
  if (sort_x_by !== 'axis_y' && limit != null && limit <= CHART_PAGE_SIZE) return false
  return moreGroups.value
})

// `data` follows the series, not the resources: several series can read the same one.
const series = reactive<{
  data: ChartSeriesData
  columns: ColumnsDefinition
}>({
  data: [],
  columns: {},
})

const REQUEST_CACHE_SIZE = 32

// Overlapping loads share a request, a failed one is dropped for the next load, and the least recently used goes first.
function requestCache<T>() {
  const cache = new Map<string, Promise<T>>()
  return (key: string, request: () => Promise<T>): Promise<T> => {
    let cached = cache.get(key)
    if (!cached) {
      const created = request()
      created.catch(() => {
        if (cache.get(key) === created) cache.delete(key)
      })
      cached = created
    }
    // Re-inserted so that the first key is always the least recently used one.
    cache.delete(key)
    cache.set(key, cached)
    if (cache.size > REQUEST_CACHE_SIZE) cache.delete(cache.keys().next().value!)
    return cached
  }
}

// Columns by resource id, kept across reloads: a new title or sort needs no new profile.
const profileRequests = requestCache<Array<ColumnDefinition>>()

async function loadColumns(chart: Chart | ChartForApi): Promise<ColumnsDefinition> {
  const ids = [...new Set(chart.content.series.map(serie => serie.resource_id).filter(Boolean))]
  const settled = await Promise.allSettled(ids.map(async id => [id, await profileRequests(id, () => getProfile(id).then(buildColumnsFromProfile))] as const))
  return Object.fromEntries(settled.filter(r => r.status === 'fulfilled').map(r => r.value))
}

type SeriesResult = { rows: TabularDataResponse['data'], moreGroups: boolean }

// So that an edit refetches only its own series.
const seriesRequests = requestCache<SeriesResult>()

function seriesData(options: FetchTabularDataOptions): Promise<SeriesResult> {
  return seriesRequests(JSON.stringify(options), () => fetchTabularData(config, options).then(response => ({
    rows: response.data,
    moreGroups: groupsBeyondPage({
      rowCount: response.data.length,
      aggregated: !!options.aggregation,
      total: response.meta.total,
      next: response.links.next,
    }),
  })))
}

let latestRequest = 0

async function fetchSeriesData() {
  const request = ++latestRequest
  const isStale = () => request !== latestRequest
  const requestedChart = props.chart
  status.value = 'pending'
  error.value = null

  try {
    // The viewer looks the columns of a series up by its resource: they come with the
    // data, or the previous chart would be drawn with the new resources' columns.
    const columnsPromise = loadColumns(requestedChart)
    if (props.chart.content.series.length === 0 || !props.chart.content.x_axis.column_x) {
      const columns = await columnsPromise
      if (isStale()) return
      loadedChart.value = requestedChart
      series.columns = columns
      series.data = requestedChart.content.series.map(() => null)
      resetNotes()
      status.value = 'success'
      return
    }

    const sortDirection = chartRequestSortDirection(props.chart)
    const requested = requestedSeriesOf(props.chart.content)
    const fetchPromises = requested
      .map(async ({ serie, index }) => {
        const xColumn = seriesColumnX(serie, props.chart.content.x_axis.column_x)
        const options: FetchTabularDataOptions = {
          columns: serie.aggregate_y ? undefined : [xColumn, serie.column_y],
          resourceId: serie.resource_id,
          page: 1,
          pageSize: CHART_PAGE_SIZE,
          sort: { column: xColumn, direction: sortDirection },
          groupBy: xColumn,
          aggregation: serie.aggregate_y
            ? {
                column: serie.column_y,
                type: serie.aggregate_y,
              }
            : undefined,
          filters: serie.filters ?? undefined,
        }
        return { index, ...await seriesData(options) }
      })

    const [settled, columns] = await Promise.all([Promise.allSettled(fetchPromises), columnsPromise])
    if (isStale()) return
    const results = settled.filter(r => r.status === 'fulfilled').map(r => r.value)
    const failures = settled.filter(r => r.status === 'rejected')
    if (results.length === 0 && failures.length > 0) throw failures[0]!.reason
    loadedChart.value = requestedChart
    series.columns = columns
    const rowsByIndex = new Map(results.map(result => [result.index, result.rows]))
    series.data = requestedChart.content.series.map((_, index) => rowsByIndex.get(index) ?? null)
    // Named as in the legend, so that two series of the same name are told apart.
    const names = seriesNames(requestedChart.content.series, t)
    // A series whose resource has no columns (failed profile) is not drawn either.
    const drawn = new Set(requestedSeriesOf(requestedChart.content, id => id in columns).map(({ index }) => index))
    failedSeriesLabels.value = requested.filter(({ index }, position) => settled[position]!.status === 'rejected' || !drawn.has(index)).map(({ index }) => names[index]!)
    // Each reason once: two series refused for the same column read one sentence.
    const reasons = new Set(failures.map(({ reason }) => tabularErrorMessage(reason, t)).filter(message => message !== null))
    seriesFailureMessage.value = [...reasons].join(' ') || null
    moreGroups.value = results.some(result => result.moreGroups)
    status.value = 'success'
  }
  catch (err) {
    if (isStale()) return
    error.value = err instanceof Error ? err : new Error('Failed to fetch series data')
    status.value = 'error'
    failedChartKey.value = chartDataKey(requestedChart)
    series.data = []
    resetNotes()
  }
}

function retry() {
  fetchSeriesData()
}

watchDebounced(() => chartDataKey(props.chart), fetchSeriesData, { debounce: config.searchDebounce ?? 300, immediate: true })
</script>
