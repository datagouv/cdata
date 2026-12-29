import type { Chart, ChartDraftForm, ChartForm, ChartForApi, DataSeries, DataSeriesType, ColumnDefinition, YAxis } from '../types/visualizations'
import type { ColumnType, TabularProfile } from '../components/TabularExplorer/types'
import type { TranslationFunction } from '../composables/useTranslation'
import { RiAreaChartLine, RiBarChartLine, RiDonutChartLine, RiLineChartLine, RiPieChartLine } from '@remixicon/vue'
import type { Component } from 'vue'
import { CHART_PAGE_SIZE } from './chartData'
import { numberAlike } from './chartStyle'
import { resolveColumnType } from './tabular'
import { TABULAR_ROW_ID_COLUMN, type TabularAggregateType } from './tabularApi'
import { copyFilter, normalizeUnit, UNIT_SEPARATOR, unitParts } from './visualizations'

// Size of the saved chart image: twice the 224×160 media box of VisualizationCard (ObjectCard
// media-size="xl"), which the API brings back within 250px. Fixed, so the preview size
// on screen does not matter.
export const CHART_IMAGE_WIDTH = 448
export const CHART_IMAGE_HEIGHT = 320

// Same limit as udata's MAX_CHART_SERIES (udata/core/visualizations/constants.py).
export const MAX_CHART_SERIES = 8

export const CHART_TYPE_ICONS: Record<DataSeriesType, Component> = {
  histogram: RiBarChartLine,
  line: RiLineChartLine,
  area: RiAreaChartLine,
  pie: RiPieChartLine,
  donut: RiDonutChartLine,
}

// Same types as udata's CIRCULAR_SERIES_TYPES (udata/core/visualizations/models.py).
export const CIRCULAR_SERIES_TYPES: ReadonlyArray<DataSeriesType> = ['pie', 'donut']

// Same aggregates as udata's CIRCULAR_AGGREGATES: a share of a total only exists for values that add up.
export const CIRCULAR_AGGREGATES: ReadonlyArray<TabularAggregateType> = ['sum', 'count']

export function isCircularType(type: DataSeriesType | null | undefined): boolean {
  return !!type && CIRCULAR_SERIES_TYPES.includes(type)
}

export function chartTypeDescription(type: DataSeriesType, t: TranslationFunction): string {
  switch (type) {
    case 'line': return t('en courbes')
    case 'histogram': return t('en barres')
    case 'area': return t('en aires')
    case 'pie': return t('en camembert')
    case 'donut': return t('en donut')
  }
}

/** A chart without its owner, privacy or extras: what the assistant creates too. */
export type ChartDraft = Pick<Chart, 'title' | 'description' | 'content'>

/**
 * Whether the series differ in type or filters. The form edits one type and one filter,
 * applied to every series on save: it would overwrite those of such a chart.
 */
export function hasMixedSeries(chart: { series: Array<Pick<DataSeries, 'type' | 'filters'>> }): boolean {
  const [first, ...others] = chart.series
  if (!first) return false
  const filters = JSON.stringify(first.filters ?? null)
  return others.some(serie => serie.type !== first.type || JSON.stringify(serie.filters ?? null) !== filters)
}

/**
 * The form fields of a chart content. The form has one type and one filter shared by
 * every series, read from the first one, and its own copy of the filter; the series
 * keep theirs only to tell a chart with mixed series. A count series counts the X
 * column by convention: its column_y is pointed at it.
 */
export function chartDraftToForm(draft: ChartDraft) {
  const content = draft.content
  const yAxis = content.y_axis
  return {
    title: draft.title,
    description: draft.description,
    x_axis: {
      column_x: content.x_axis.column_x,
      type: content.x_axis.type,
      limit: content.x_axis.limit ?? null,
      sort_combined: content.x_axis.sort_x_by && content.x_axis.sort_x_direction
        ? `${content.x_axis.sort_x_by}-${content.x_axis.sort_x_direction}`
        : '',
    },
    y_axis: {
      label: yAxis?.label || '',
      min: yAxis?.min ?? null,
      max: yAxis?.max ?? null,
      unit: yAxis?.unit ?? '',
      unit_position: yAxis?.unit_position || 'suffix',
    },
    // Field by field: a series from the assistant may carry keys the form does not know.
    series: content.series.map(serie => ({
      type: serie.type ?? null,
      column_y: serie.aggregate_y === 'count' ? content.x_axis.column_x : serie.column_y ?? '',
      aggregate_y: serie.aggregate_y || '',
      resource_id: serie.resource_id,
      column_x_name_override: serie.column_x_name_override,
      filters: serie.filters ?? null,
    })),
    chart_type: content.series[0]?.type ?? null,
    filter: copyFilter(content.series[0]?.filters ?? null),
  } satisfies ChartDraftForm
}

export function toChartApi(chartForm: ChartForm): ChartForApi {
  const xAxis = {
    column_x: chartForm.x_axis.column_x,
    type: chartForm.x_axis.type,
    limit: chartForm.x_axis.limit ?? null,
    sort_x_by: chartForm.x_axis.sort_combined
      ? (chartForm.x_axis.sort_combined.split('-')[0] as 'axis_x' | 'axis_y')
      : null,
    sort_x_direction: chartForm.x_axis.sort_combined
      ? (chartForm.x_axis.sort_combined.split('-')[1] as 'asc' | 'desc')
      : null,
  }

  return {
    ...chartForm.owned,
    title: chartForm.title,
    description: chartForm.description,
    private: chartForm.private,
    content: {
      class: 'Chart',
      x_axis: xAxis,
      y_axis: {
        label: chartForm.y_axis.label ?? null,
        min: chartForm.y_axis.min ?? null,
        max: chartForm.y_axis.max ?? null,
        unit: normalizeUnit(chartForm.y_axis.unit),
        unit_position: chartForm.y_axis.unit_position ?? null,
      },
      series: chartForm.series.map(serie => ({
        ...serie,
        type: chartForm.chart_type ?? serie.type,
        aggregate_y: serie.aggregate_y || null,
        filters: chartForm.filter ?? null,
      })),
    },
    extras: chartForm.extras,
  }
}

export function buildColumnsFromProfile(profile: { profile: TabularProfile }): Array<ColumnDefinition> {
  return profile.profile.header.filter(name => name !== TABULAR_ROW_ID_COLUMN).map((name) => {
    const colInfo = profile.profile.columns[name]
    const isCategorical = profile.profile.categorical?.includes(name) ?? false
    // api-tabular only sums or averages a column stored as a number, whatever its year format.
    const colType = resolveColumnType({ python_type: colInfo?.python_type ?? 'unknown' }, isCategorical)
    const colProfile = profile.profile.profile?.[name]
    return {
      name,
      type: colType,
      min: normalizeProfileNumber(colProfile?.min, colType),
      max: normalizeProfileNumber(colProfile?.max, colType),
      // The profile gives 0 when it did not count them (long or unique texts)
      values: colProfile?.nb_distinct ? colProfile.nb_distinct + (colProfile.nb_missing_values > 0 ? 1 : 0) : undefined,
    }
  })
}

/** Whether all the values of `column` fit in the groups a chart fetches. */
export function fitsInChart(column: ColumnDefinition): boolean {
  return column.values !== undefined && column.values <= CHART_PAGE_SIZE
}

/**
 * X column of a new chart: the first one that fits in a chart, so that the default count
 * chart is not truncated; the first column when none does.
 */
export function defaultXColumn(columns: Array<ColumnDefinition>): ColumnDefinition | undefined {
  return columns.find(fitsInChart) ?? columns[0]
}

function normalizeProfileNumber(value: number | string | undefined, type: ColumnType): number | undefined {
  if (value === undefined || value === null) return undefined
  if (type === 'date' && typeof value === 'string') {
    const timestamp = new Date(value).getTime()
    return Number.isNaN(timestamp) ? undefined : timestamp
  }
  const parsed = Number(value)
  return Number.isNaN(parsed) ? undefined : parsed
}

/** Y axis tick label in the locale, with the chart unit: abbreviated from a thousand on (1,2 k, 3,45 M). */
export function formatYAxisValue(value: number, locale: string, yAxis: Pick<YAxis, 'unit' | 'unit_position'> | null | undefined): string {
  // Two compact fraction digits keep close ticks (1,22 M / 1,24 M) apart.
  const options: Intl.NumberFormatOptions = Math.abs(value) >= 1000
    ? { notation: 'compact', maximumFractionDigits: 2 }
    : { maximumFractionDigits: 10 }
  return unitParts(new Intl.NumberFormat(locale, options).format(value), yAxis?.unit ?? null, yAxis?.unit_position ?? null).join(UNIT_SEPARATOR)
}

/** Legend and tooltip name of a series: the calculation spelled out, not the `column__sum` key. */
export function seriesLabel(serie: Pick<DataSeries, 'column_y' | 'aggregate_y'>, t: TranslationFunction): string {
  const column = serie.column_y ?? ''
  switch (serie.aggregate_y) {
    case 'sum': return t('Somme de {column}', { column })
    case 'avg': return t('Moyenne de {column}', { column })
    case 'min': return t('Minimum de {column}', { column })
    case 'max': return t('Maximum de {column}', { column })
    // A count series counts the rows of each X value: its column is the X column.
    case 'count': return t('Nombre de lignes')
    default: return column
  }
}

/** The label of each series, numbered by its place in the chart as the legend numbers cut labels: ECharts merges same-named series. */
export function seriesNames(series: Array<Pick<DataSeries, 'column_y' | 'aggregate_y'>>, t: TranslationFunction): Array<string> {
  const labels = series.map(serie => seriesLabel(serie, t))
  return numberAlike(labels, index => `${labels[index]} (${index + 1})`)
}
