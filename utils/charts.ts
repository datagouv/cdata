import { aggregateNeedsColumn, TABULAR_AGGREGATES } from '@datagouv/components-next'
import type { ChartForm, ColumnDefinition, DataSeriesForm, TabularAggregateType, TranslationFunction } from '@datagouv/components-next'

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
    fillSeriesColumnY(serie, columnX, columns, taken)
  }
}

export function fillSeriesColumnY(serie: DataSeriesForm, columnX: string, columns: Array<ColumnDefinition>, taken: Array<string>) {
  const calculation = getSerieCalculation(serie)
  // The X column as Y only draws X against itself, so it is never a default.
  const options = calculation === 'count'
    ? []
    : getSerieColumnYOptions(calculation, columns).filter(column => column.name !== columnX)
  const column = options.find(column => !taken.includes(column.name)) ?? options[0]
  if (column) {
    serie.column_y = column.name
  }
  else if (columnX) {
    serie.column_y = columnX
    serie.aggregate_y = 'count'
  }
}

// No type or filter of its own: on save every series takes those of the form.
export function newSeriesForm(form: Pick<ChartForm, 'x_axis' | 'series'>, resourceId: string, columns: Array<ColumnDefinition>): DataSeriesForm {
  const serie: DataSeriesForm = {
    type: null,
    column_y: '',
    aggregate_y: 'sum',
    resource_id: resourceId,
    column_x_name_override: null,
    filters: null,
  }
  fillSeriesColumnY(serie, form.x_axis.column_x, columns, columnsTakenByOthers(form.series, serie))
  return serie
}
