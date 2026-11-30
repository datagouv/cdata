import { aggregateNeedsColumn } from '@datagouv/components-next'
import type { ColumnDefinition, TabularAggregateType } from '@datagouv/components-next'
import { getSerieColumnYOptions } from '~/utils/charts'

export function indicatorColumnOptions(aggregate: TabularAggregateType, columns: Array<ColumnDefinition>): Array<ColumnDefinition> {
  return getSerieColumnYOptions(aggregateNeedsColumn(aggregate) ? aggregate : 'none', columns)
}

export function keepIndicatorColumn(column: string | null, aggregate: TabularAggregateType, columns: Array<ColumnDefinition>): string | null {
  return indicatorColumnOptions(aggregate, columns).some(option => option.name === column) ? column : null
}

// While the profile is pending or failed, the stored column still shows: it is kept and saved.
export function indicatorColumnValue(column: string | null, columns: Array<ColumnDefinition>): ColumnDefinition | null {
  if (!column) return null
  return columns.find(option => option.name === column) ?? { name: column, type: 'text' }
}
