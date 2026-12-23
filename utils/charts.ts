import { aggregateNeedsColumn, CIRCULAR_AGGREGATES, copyFilter, isCircularType, MAX_CHART_SERIES, TABULAR_AGGREGATES } from '@datagouv/components-next'
import type { ChartForm, ColumnDefinition, DataSeriesForm, DataSeriesType, TabularAggregateType, TranslationFunction } from '@datagouv/components-next'

/**
 * Keep a combined sort value only if it still exists among the available options.
 * Returns an empty string when the value is missing or already empty.
 */
export function keepValidSortCombined<T extends string>(currentSortCombined: T, availableValues: Array<T>): T {
  if (!currentSortCombined) {
    return '' as T
  }
  return availableValues.includes(currentSortCombined) ? currentSortCombined : '' as T
}

/** What the Y axis shows: an aggregate of a column, or its raw values ('none'). */
export type SerieCalculation = TabularAggregateType | 'none'

export function getSerieCalculation(serie: Pick<DataSeriesForm, 'aggregate_y'>): SerieCalculation {
  return serie.aggregate_y || 'none'
}

export function calculationNeedsColumn(calculation: SerieCalculation): boolean {
  return calculation === 'none' || aggregateNeedsColumn(calculation)
}

export type ColumnsOf = (resourceId: string) => Array<ColumnDefinition> | null

// A pending or failed profile cannot offer the column: the stored series is kept as it is.
export function serieRequiresColumnY(serie: Pick<DataSeriesForm, 'aggregate_y' | 'column_y' | 'resource_id'>, columnsOf: ColumnsOf): boolean {
  return !serie.column_y && calculationNeedsColumn(getSerieCalculation(serie)) && columnsOf(serie.resource_id) !== null
}

export function columnYMessage(t: TranslationFunction, serie: Pick<DataSeriesForm, 'aggregate_y'>): string {
  return getSerieCalculation(serie) === 'none' ? t('Choisissez la colonne à afficher.') : t('Choisissez une colonne pour ce calcul.')
}

// null columns are unknown (profile pending or failed): nothing is disabled on a guess.
export function aggregateOptions(t: TranslationFunction, columns: Array<ColumnDefinition> | null): Array<{ value: TabularAggregateType, label: string, disabled: boolean }> {
  const noNumberColumn = columns !== null && !columns.some(column => column.type === 'number')
  const labels: Record<TabularAggregateType, string> = {
    count: t('Compter les lignes'),
    sum: t('Somme'),
    avg: t('Moyenne'),
    min: t('Minimum'),
    max: t('Maximum'),
  }
  return TABULAR_AGGREGATES.map(value => ({ value, label: labels[value], disabled: aggregateNeedsColumn(value) && noNumberColumn }))
}

export function getSerieColumnYOptions(calculation: SerieCalculation, columns: Array<ColumnDefinition>): Array<ColumnDefinition> {
  if (calculation === 'none') return columns
  return columns.filter(column => column.type === 'number')
}

export function columnsTakenByOthers(series: Array<DataSeriesForm>, serie: DataSeriesForm): Array<string> {
  return series.filter(other => other !== serie).map(other => other.column_y)
}

export function applySerieCalculation(serie: DataSeriesForm, calculation: SerieCalculation, columnX: string, columns: Array<ColumnDefinition> | null, taken: Array<string>) {
  const wasCount = getSerieCalculation(serie) === 'count'
  if (calculation === 'count') {
    // A count series counts the X column by convention.
    serie.column_y = columnX
    serie.aggregate_y = 'count'
    return
  }
  serie.aggregate_y = calculation === 'none' ? null : calculation
  if (!columns) return
  const leavesCountForAggregate = wasCount && calculation !== 'none'
  const storedColumnMissing = serie.column_y !== '' && !columns.some(column => column.name === serie.column_y)
  if (leavesCountForAggregate || (!storedColumnMissing && !getSerieColumnYOptions(calculation, columns).some(column => column.name === serie.column_y))) {
    // Without a column for it, the calculation stays: the field error asks for one.
    serie.column_y = defaultColumnY(calculation, columnX, columns, taken) ?? ''
  }
}

function defaultColumnY(calculation: SerieCalculation, columnX: string, columns: Array<ColumnDefinition>, taken: Array<string>): string | undefined {
  if (calculation === 'count') return undefined
  // The X column as Y only draws X against itself, so it is never a default.
  const options = getSerieColumnYOptions(calculation, columns).filter(column => column.name !== columnX)
  return (options.find(column => !taken.includes(column.name)) ?? options[0])?.name
}

export function fillSeriesColumnY(serie: DataSeriesForm, columnX: string, columns: Array<ColumnDefinition>, taken: Array<string>) {
  const column = defaultColumnY(getSerieCalculation(serie), columnX, columns, taken)
  if (column) {
    serie.column_y = column
  }
  else if (columnX) {
    serie.column_y = columnX
    serie.aggregate_y = 'count'
  }
}

// The rules of udata's circular_chart_error that the series decide.
export function chartTypeEnabled(type: DataSeriesType, series: Array<Pick<DataSeriesForm, 'aggregate_y'>>): boolean {
  if (!isCircularType(type)) return true
  if (series.length > 1) return false
  const aggregate = series[0]?.aggregate_y
  return !aggregate || CIRCULAR_AGGREGATES.includes(aggregate)
}

export function canAddSeries(chart: Pick<ChartForm, 'series' | 'chart_type'>): boolean {
  return chart.series.length < MAX_CHART_SERIES && !isCircularType(chart.chart_type)
}

export function newSeriesForm(form: Pick<ChartForm, 'x_axis' | 'series' | 'chart_type' | 'filter'>, resourceId: string, columns: Array<ColumnDefinition>): DataSeriesForm {
  const serie: DataSeriesForm = {
    type: form.chart_type ?? null,
    column_y: '',
    aggregate_y: 'sum',
    resource_id: resourceId,
    column_x_name_override: null,
    filters: copyFilter(form.filter),
  }
  fillSeriesColumnY(serie, form.x_axis.column_x, columns, columnsTakenByOthers(form.series, serie))
  return serie
}
