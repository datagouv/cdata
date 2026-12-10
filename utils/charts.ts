import { aggregateNeedsColumn, TABULAR_AGGREGATES } from '@datagouv/components-next'
import type { ColumnDefinition, DataSeriesForm, TabularAggregateType, TranslationFunction } from '@datagouv/components-next'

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

export function applySerieCalculation(serie: DataSeriesForm, calculation: SerieCalculation, columnX: string, columns: Array<ColumnDefinition> | null) {
  if (calculation === 'count') {
    // A count series counts the X column by convention.
    serie.column_y = columnX
    serie.aggregate_y = 'count'
    return
  }
  serie.aggregate_y = calculation === 'none' ? null : calculation
  if (!columns) return
  const options = getSerieColumnYOptions(calculation, columns)
  if (!options.some(column => column.name === serie.column_y)) {
    serie.column_y = options[0]?.name ?? ''
  }
}
