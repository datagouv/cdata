<template>
  <div
    ref="chartContainer"
    role="img"
    :aria-label="description"
    class="w-full"
    :style="{ height: `${previewHeight}px` }"
  />
</template>

<script setup lang="ts">
import { format, use, type ComposeOption } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart, type BarSeriesOption, type LineSeriesOption } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent, DatasetComponent } from 'echarts/components'
import { init, type ECharts as EChartsType } from 'echarts'
import { useElementSize } from '@vueuse/core'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { CHART_IMAGE_HEIGHT, CHART_IMAGE_WIDTH, formatYAxisValue, seriesLabel, seriesNames } from '../../functions/charts'
import { CHART_PAGE_SIZE, requestedSeriesOf, seriesColumnX } from '../../functions/chartData'
import { BAR_DECALS, CHART_COLORS, LEGEND_FONT, LEGEND_GAP, LEGEND_ITEM_HEIGHT, LEGEND_ITEM_WIDTH, LEGEND_PADDING, LEGEND_ROW_STEP, LINE_SYMBOLS, LINE_TYPES, legendHeight, legendLabelMaxWidth, legendLabels, legendRows } from '../../functions/chartStyle'
import { useFormatDate } from '../../functions/dates'
import { humanJoin } from '../../functions/helpers'
import type { Chart, ChartSeriesData, ColumnDefinition, ColumnsDefinition, XAxis, XAxisForm, ChartForApi } from '../../types/visualizations'
import { useTranslation } from '../../composables/useTranslation'

use([CanvasRenderer, LineChart, BarChart, TitleComponent, TooltipComponent, LegendComponent, GridComponent, DatasetComponent])

const props = defineProps<{
  chart: Chart | ChartForApi
  series: {
    data: ChartSeriesData
    /** Columns of each resource, keyed by resource id. */
    columns: ColumnsDefinition
  }
}>()

const { locale, t } = useTranslation()
const { formatDate } = useFormatDate()
const chartContainer = ref<HTMLElement | null>(null)
let echartsInstance: EChartsType | null = null

// Room under the plot for the X labels and the X axis name (nameLocation 'middle').
const GRID_BOTTOM = 60
// Below the grid: the X axis name, plus a gap wider than between legend rows.
const AXIS_NAME_ROOM = 30
// Inline rather than h-96: the site's Tailwind utilities are !important, they would win.
const PREVIEW_HEIGHT = 384

// Long category labels end with an ellipsis; the axis tooltip shows them whole.
const CATEGORY_LABEL_WIDTH = 80

// Dense line series turn into a solid bead of markers: keep at most this many
// evenly spaced ones (size 0 hides the rest; the axis tooltip still covers
// every point). Each series starts at its own offset within the step so
// overlapping series do not stack their markers on the same x positions.
const MAX_LINE_SYMBOLS = 12
const LINE_SYMBOL_SIZE = 8

function lineSymbolSize(pointCount: number, seriesIndex: number, seriesCount: number) {
  const step = Math.max(1, Math.ceil(pointCount / MAX_LINE_SYMBOLS))
  const offset = Math.floor((seriesIndex * step) / seriesCount)
  return (_value: unknown, params: { dataIndex: number }) =>
    params.dataIndex % step === offset ? LINE_SYMBOL_SIZE : 0
}

// Rendered off screen: the preview is wide on desktop and tall on mobile.
// No legend: at the image size its rows would take the room of the plot.
function capture(): string | null {
  const option = echartsOption.value
  if (!echartsInstance || !option) return null
  const offscreen = init(document.createElement('div'), null, { width: CHART_IMAGE_WIDTH, height: CHART_IMAGE_HEIGHT })
  try {
    offscreen.setOption({ ...option, legend: { ...option.legend, show: false }, animation: false })
    return offscreen.getDataURL({ type: 'png', pixelRatio: 1, backgroundColor: '#fff' })
  }
  finally {
    offscreen.dispose()
  }
}

defineExpose({ capture })

// ECharts has a dedicated 'time' axis type for continuous date values.
function mapXAxisType(xAxis: XAxis | XAxisForm): 'category' | 'value' | 'time' {
  if (!xAxis) return 'category'
  if (xAxis.type !== 'continuous') return 'category'
  return isDateAxis.value ? 'time' : 'value'
}

function allYValuesAreIntegers(plotted: Array<PlottedSeries>): boolean {
  return plotted.every(({ yColumn, rows }) => rows.every((row) => {
    const value = row[yColumn]
    return value === null || value === undefined || Number.isInteger(Number(value))
  }))
}

function buildXAxisFormatter(column: ColumnDefinition | null, options?: Intl.DateTimeFormatOptions): ((value: string | number | Date) => string) | undefined {
  if (column?.type !== 'date') return undefined
  return (value: string | number | Date) => {
    if (value === null || value === undefined) return ''
    const date = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    return formatDate(date, options ?? { dateStyle: 'short' })
  }
}

// Years (whole numbers from 1000 to 2999) read without a thousands separator:
// "2018", not "2 018" nor ECharts' default "2,018".
function xValuesAreYears(plotted: Array<PlottedSeries>): boolean {
  const values = plotted.flatMap(p => p.rows.map(row => row[p.xColumn])).filter(v => v !== null && v !== undefined)
  return values.length > 0 && values.every(v => typeof v === 'number' && Number.isInteger(v) && v >= 1000 && v <= 2999)
}

function buildXNumberFormatter(years: boolean): (value: number) => string {
  const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 10, useGrouping: !years })
  return (value: number) => formatter.format(value)
}

function parseXValueAsDate(row: Record<string, unknown>, xColumn: string): Record<string, unknown> {
  const value = row[xColumn]
  if (value === null || value === undefined || value instanceof Date) return row
  if (typeof value === 'string') {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) {
      return { ...row, [xColumn]: date }
    }
  }
  return row
}

const xAxisColumn = computed(() => {
  const columnName = props.chart.content.x_axis.column_x
  if (!columnName) return null
  for (const columns of Object.values(props.series.columns)) {
    const column = columns.find(c => c.name === columnName)
    if (column) return column
  }
  return null
})

const isDateAxis = computed(() => xAxisColumn.value?.type === 'date')

type PlottedSeries = { xColumn: string, yColumn: string, rows: Array<Record<string, unknown>> }

function xAxisBounds(plotted: Array<PlottedSeries>): { min: number | undefined, max: number | undefined } {
  let min: number | undefined
  let max: number | undefined
  for (const { xColumn, rows } of plotted) {
    for (const row of rows) {
      const value = row[xColumn]
      if (value === null || value === undefined) continue
      const numericValue = value instanceof Date
        ? value.getTime()
        : isDateAxis.value && typeof value === 'string' ? new Date(value).getTime() : Number(value)
      if (Number.isNaN(numericValue)) continue
      if (min === undefined || numericValue < min) min = numericValue
      if (max === undefined || numericValue > max) max = numericValue
    }
  }
  return { min, max }
}

const drawnChart = computed(() => {
  const seriesCount = props.chart.content.series.length
  if (seriesCount === 0) return

  let referenceXs: Array<unknown> | null = null
  const xKey = (x: unknown) => x instanceof Date ? x.getTime() : String(x)
  // The profile bounds span the whole column: once values are left out (filter,
  // limit, truncation), they would stretch the axis over values that are not drawn.
  let valuesLeftOut = false

  const xAxisType = mapXAxisType(props.chart.content.x_axis)
  const isTimeAxis = xAxisType === 'time'

  const names = seriesNames(props.chart.content.series, t)
  // The rule of the data loading and of the form's Y sort: a series whose profile failed is neither drawn nor the reference.
  const requested = requestedSeriesOf(props.chart.content, id => id in props.series.columns)
  const referenceIndex = requested[0]?.index ?? -1
  const seriesArray = requested.map(({ serie: s, index: seriesIndex }) => {
    const xColumn = seriesColumnX(s, props.chart.content.x_axis.column_x)
    const yColumn = s.aggregate_y ? `${s.column_y}__${s.aggregate_y}` : s.column_y
    const resourceColumns = props.series.columns[s.resource_id]!
    const rawData = props.series.data[seriesIndex]
    if (!s.type || !rawData) {
      return null
    }

    // Only a time axis needs Date values: on a category axis each Date object
    // would be a distinct category, so the series would not share their X values.
    const sortedData = isTimeAxis
      ? rawData.map(row => parseXValueAsDate(row, xColumn))
      : [...rawData]
    const isReference = seriesIndex === referenceIndex
    const sortBy = props.chart.content.x_axis.sort_x_by ?? (isDateAxis.value ? 'axis_x' : null)
    const ownSortBy = sortBy === 'axis_y' && !isReference ? null : sortBy
    const sortDirection = props.chart.content.x_axis.sort_x_direction ?? 'asc'

    if (ownSortBy && sortDirection && props.chart.content.x_axis.column_x) {
      const sortKey = ownSortBy === 'axis_y' ? yColumn : xColumn
      sortedData.sort((a, b) => {
        const valA = a[sortKey]
        const valB = b[sortKey]

        const aNullish = valA === null || valA === undefined
        const bNullish = valB === null || valB === undefined
        if (aNullish && bNullish) return 0
        if (aNullish) return sortDirection === 'asc' ? -1 : 1
        if (bNullish) return sortDirection === 'asc' ? 1 : -1

        if (valA instanceof Date && valB instanceof Date) {
          const timeA = valA.getTime()
          const timeB = valB.getTime()
          if (timeA < timeB) return sortDirection === 'asc' ? -1 : 1
          if (timeA > timeB) return sortDirection === 'asc' ? 1 : -1
          return 0
        }

        if (typeof valA === 'boolean' && typeof valB === 'boolean') {
          if (valA === valB) return 0
          // false comes before true in ascending order
          if (valB) return sortDirection === 'asc' ? -1 : 1
          return sortDirection === 'asc' ? 1 : -1
        }

        const numA = Number(valA)
        const numB = Number(valB)
        const bothNumeric = !isNaN(numA) && !isNaN(numB)

        if (bothNumeric) {
          if (numA < numB) return sortDirection === 'asc' ? -1 : 1
          if (numA > numB) return sortDirection === 'asc' ? 1 : -1
          return 0
        }

        const strA = String(valA)
        const strB = String(valB)
        return strA.localeCompare(strB, locale, {
          sensitivity: 'base',
          numeric: true,
        }) * (sortDirection === 'asc' ? 1 : -1)
      })
    }

    // The first series requested, the one the form's Y sort names, decides the X
    // order and, with a limit, the kept X values. When sorting by Y each series
    // would otherwise rank X on its own column: the other series are reordered
    // and cut to its X values (a missing X gives an empty point) so they stay
    // aligned. When it failed, no other series ranks X in its place.
    const limit = props.chart.content.x_axis.limit
    const limited = limit != null && limit < sortedData.length
    if (s.filters || rawData.length >= CHART_PAGE_SIZE || limited) valuesLeftOut = true
    let limitedData = limited ? sortedData.slice(0, limit) : sortedData
    if (isReference) {
      referenceXs = limitedData.map(row => row[xColumn])
    }
    else if (sortBy === 'axis_y' && referenceXs) {
      const byX = new Map(sortedData.map(row => [xKey(row[xColumn]), row]))
      limitedData = referenceXs.map(x => byX.get(xKey(x)) ?? { [xColumn]: x })
    }

    // Coloured by its index, not its drawing order: a series that failed leaves its colour unused.
    const color = CHART_COLORS[seriesIndex % CHART_COLORS.length]
    const decal = s.type === 'histogram' ? BAR_DECALS[seriesIndex % BAR_DECALS.length] : undefined
    const lineOptions = s.type === 'histogram'
      ? {}
      // showAllSymbol: ECharts' own 'auto' thinning (category axes) would
      // fight the evenly spaced selection.
      : {
          smooth: true,
          showAllSymbol: true,
          symbol: LINE_SYMBOLS[seriesIndex % LINE_SYMBOLS.length],
          symbolSize: lineSymbolSize(limitedData.length, seriesIndex, seriesCount),
          lineStyle: { type: LINE_TYPES[seriesIndex % LINE_TYPES.length], color },
        }

    return {
      xColumn,
      yColumn,
      name: names[seriesIndex]!,
      number: seriesIndex + 1,
      series: {
        type: s.type === 'histogram' ? 'bar' : 'line',
        ...lineOptions,
        itemStyle: decal ? { color, decal } : { color },
        dimensions: s.aggregate_y ? [xColumn, yColumn] : resourceColumns.map(c => c.name),
        encode: {
          x: xColumn,
          y: yColumn,
        },
      } as LineSeriesOption | BarSeriesOption,
      data: {
        source: limitedData,
        dimensions: s.aggregate_y ? [xColumn, yColumn] : resourceColumns.map(c => c.name),
      },
    }
  })

  const seriesData = {
    series: [] as Array<LineSeriesOption | BarSeriesOption>,
    data: [] as Array<Record<string, unknown>>,
  }
  const plotted: Array<PlottedSeries> = []
  // A failed series leaves its number unused, as in the form's « Série N ».
  const seriesNumbers: Array<number> = []

  for (const curr of seriesArray) {
    if (!curr) continue
    seriesData.series.push({ ...curr.series, name: curr.name, datasetIndex: seriesData.data.length })
    seriesData.data.push(curr.data)
    plotted.push({ xColumn: curr.xColumn, yColumn: curr.yColumn, rows: curr.data.source })
    seriesNumbers.push(curr.number)
  }

  const shownBounds = xAxisBounds(plotted)
  const yearAxis = xAxisType === 'value' && xValuesAreYears(plotted)
  const xNumberFormatter = buildXNumberFormatter(yearAxis)
  const xMin = valuesLeftOut ? shownBounds.min : xAxisColumn.value?.min ?? shownBounds.min
  const xMax = valuesLeftOut ? shownBounds.max : xAxisColumn.value?.max ?? shownBounds.max

  const option = {
    dataset: [...seriesData.data],
    textStyle: {
      fontFamily: 'Marianne, arial, sans-serif',
    },
    tooltip: {
      trigger: 'axis' as const,
      formatter: (params: Array<{ value: Record<string, unknown>, axisValue: unknown, axisValueLabel: string, seriesName: string, seriesIndex: number }>) => {
        const valueFormatter = new Intl.NumberFormat(locale)
        const xAxisFormatter = buildXAxisFormatter(xAxisColumn.value, { dateStyle: 'medium' })
        const first = params[0]
        if (!first) return ''
        const axisLabel = xAxisFormatter
          ? xAxisFormatter(first.axisValueLabel)
          : xAxisType === 'value' && typeof first.axisValue === 'number' ? xNumberFormatter(first.axisValue) : first.axisValueLabel
        let tooltip = `<strong>${format.encodeHTML(String(axisLabel))}</strong><br>`
        for (const param of params) {
          const yColumn = plotted[param.seriesIndex]?.yColumn
          const value = yColumn === undefined ? undefined : param.value[yColumn]
          const formatted = value === null || value === undefined ? '–' : valueFormatter.format(Number(value))
          tooltip += `${format.encodeHTML(param.seriesName)}: <strong>${formatted}</strong><br>`
        }
        return tooltip
      },
    },
    legend: {
      show: seriesCount > 1,
      bottom: 0,
      itemGap: LEGEND_GAP,
      itemWidth: LEGEND_ITEM_WIDTH,
      itemHeight: LEGEND_ITEM_HEIGHT,
      padding: LEGEND_PADDING,
      // A click would hide a series, which no keyboard control can do (RGAA 7.3).
      selectedMode: false,
      // A cut label reads whole on hover.
      tooltip: { show: true },
    },
    grid: {
      top: 60,
      bottom: GRID_BOTTOM,
      left: 20,
      right: 20,
      containLabel: true,
    },
    xAxis: {
      type: xAxisType,
      name: (props.chart.content.x_axis as XAxis).column_x,
      // 'end' (the default) renders the name past the grid edge, where it gets
      // clipped by the canvas; 'middle' centers it under the axis.
      nameLocation: 'middle' as const,
      // Clears the axis labels between the axis line and the name.
      nameGap: 30,
      min: xAxisType !== 'category' ? xMin : undefined,
      max: xAxisType !== 'category' ? xMax : undefined,
      minInterval: yearAxis ? 1 : undefined,
      ...(xAxisType === 'value' ? { axisPointer: { label: { formatter: ({ value }: { value: unknown }) => xNumberFormatter(Number(value)) } } } : {}),
      // 'auto' + hideOverlap: ECharts skips labels that don't fit instead of
      // overlapping them; merged with the date formatter.
      axisLabel: {
        interval: xAxisType === 'category' ? 'auto' as const : undefined,
        hideOverlap: true,
        width: CATEGORY_LABEL_WIDTH,
        overflow: 'truncate' as const,
        ...(isDateAxis.value ? { formatter: buildXAxisFormatter(xAxisColumn.value) } : {}),
        ...(xAxisType === 'value' ? { formatter: xNumberFormatter } : {}),
      },
    },
    yAxis: {
      type: 'value' as const,
      name: props.chart.content.y_axis?.label ?? undefined,
      min: props.chart.content.y_axis?.min ?? undefined,
      max: props.chart.content.y_axis?.max ?? undefined,
      // Integer data (counts…) must not get fractional ticks like 0,2 or 0,4.
      minInterval: allYValuesAreIntegers(plotted) ? 1 : undefined,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number) => formatYAxisValue(value, locale, props.chart.content.y_axis),
      },
    },
    series: seriesData.series,
  } satisfies ComposeOption<
    | BarSeriesOption
    | LineSeriesOption
  >
  return { option, seriesNumbers }
})

const echartsOption = computed(() => drawnChart.value?.option)

let measureContext: CanvasRenderingContext2D | undefined
function measureLabel(label: string): number {
  // Only measured once laid out, in a browser, where a canvas has a 2D context.
  measureContext ??= document.createElement('canvas').getContext('2d')!
  measureContext.font = LEGEND_FONT
  return measureContext.measureText(label).width
}

type ChartOption = NonNullable<typeof echartsOption.value>
type LegendLayout = { labels: Array<string>, rows: number }

// Cut here, not by ECharts' truncation: it keeps the start, and series differing by their end would read the same.
function legendLayoutAt(option: ChartOption, seriesNumbers: Array<number>, width: number): LegendLayout {
  const names = option.series.map(serie => String(serie.name))
  if (!option.legend.show) return { labels: names, rows: 0 }
  // Before the container is laid out its width is 0: nothing to cut the labels to yet.
  if (width <= 0) return { labels: names, rows: 1 }
  const labels = legendLabels(names, legendLabelMaxWidth(width), measureLabel, seriesNumbers)
  return { labels, rows: legendRows(labels.map(measureLabel), width) }
}

// ECharts lays the grid out without its wrapped legend, which at several rows would cover the X axis.
function legendOption(option: ChartOption, layout: LegendLayout) {
  if (!option.legend.show) return {}
  const labels = new Map(option.series.map((serie, index) => [String(serie.name), layout.labels[index]!]))
  return {
    legend: { ...option.legend, formatter: (name: string) => labels.get(name) ?? name },
    grid: { ...option.grid, bottom: AXIS_NAME_ROOM + legendHeight(layout.rows) },
  }
}

const { width: containerWidth } = useElementSize(chartContainer)
const legendLayout = computed(() => drawnChart.value && legendLayoutAt(drawnChart.value.option, drawnChart.value.seriesNumbers, containerWidth.value))
// The preview grows by the legend rows after the first: the plot keeps its height.
const previewHeight = computed(() => PREVIEW_HEIGHT + Math.max(0, (legendLayout.value?.rows ?? 0) - 1) * LEGEND_ROW_STEP)

// Describes what is drawn: a series that failed is left out, and the values are those
// kept by the limit and by the alignment on the first series.
const description = computed(() => {
  const option = echartsOption.value
  const drawn = option?.series ?? []
  const sources = (option?.dataset ?? []).map(dataset => (dataset.source as Array<unknown>).length)
  const types = drawn.length > 0
    ? drawn.map(s => s.type === 'bar' ? t('en barres') : t('en courbes'))
    : props.chart.content.series.filter(s => s.type).map(s => s.type === 'histogram' ? t('en barres') : t('en courbes'))
  const labels = drawn.length > 0
    ? drawn.map(s => String(s.name))
    : props.chart.content.series.filter(s => s.type).map(s => seriesLabel(s, t))
  return t('Graphique {types} : {x} en abscisse, {y} en ordonnée, aucune valeur. | Graphique {types} : {x} en abscisse, {y} en ordonnée, {n} valeur. | Graphique {types} : {x} en abscisse, {y} en ordonnée, {n} valeurs.', {
    types: humanJoin([...new Set(types)]),
    x: props.chart.content.x_axis.column_x ?? '',
    y: humanJoin(labels),
    n: Math.max(0, ...sources),
  })
})

onMounted(() => {
  if (chartContainer.value) {
    echartsInstance = init(chartContainer.value)
    updateChart()
  }
})

onUnmounted(() => {
  if (echartsInstance) {
    echartsInstance.dispose()
    echartsInstance = null
  }
})

watch(() => props.chart, updateChart, { deep: true })

watch(() => props.series, updateChart, { deep: true })

// ECharts keeps its canvas size until told: resize once the container has its new width and height.
watch([containerWidth, previewHeight], async () => {
  await nextTick()
  echartsInstance?.resize()
  // Merged into the drawn chart: a full update would replay its animation at every step of the resize.
  const option = echartsOption.value
  const layout = legendLayout.value
  if (echartsInstance && option && layout) echartsInstance.setOption(legendOption(option, layout))
})

function updateChart() {
  const option = echartsOption.value
  const layout = legendLayout.value
  if (echartsInstance && option && layout) {
    echartsInstance.setOption({ ...option, ...legendOption(option, layout) }, { notMerge: true })
  }
}
</script>
