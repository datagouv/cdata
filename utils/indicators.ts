import { aggregateNeedsColumn } from '@datagouv/components-next'
import type { ColumnDefinition, TabularAggregateType } from '@datagouv/components-next'
import { getSerieColumnYOptions } from '~/utils/charts'

// A count counts the rows; unknown columns (profile pending or failed) keep the stored one.
export function keepIndicatorColumn(column: string | null, aggregate: TabularAggregateType, columns: Array<ColumnDefinition> | null): string | null {
  if (!aggregateNeedsColumn(aggregate)) return null
  if (!columns) return column
  return getSerieColumnYOptions(aggregate, columns).some(option => option.name === column) ? column : null
}
