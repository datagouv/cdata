import type { PluginConfig } from '../config'
import type { Indicator, IndicatorContent, IndicatorDraftForm, IndicatorForApi, IndicatorForm, UnitPosition } from '../types/visualizations'
import { aggregateNeedsColumn, fetchTabularData } from './tabularApi'
import { copyFilter, normalizeUnit, unitParts } from './visualizations'

type IndicatorQuery = Pick<IndicatorContent, 'resource_id' | 'column' | 'aggregate' | 'filters'>

// Unit, position and title are left out: changing them must not refetch the value.
export function indicatorDataKey({ resource_id, column, aggregate, filters }: IndicatorQuery): string {
  return JSON.stringify({ resource_id, column, aggregate, filters })
}

export function isIndicatorComplete({ resource_id, column, aggregate }: Pick<IndicatorContent, 'resource_id' | 'column' | 'aggregate'>): boolean {
  return Boolean(resource_id) && (!aggregateNeedsColumn(aggregate) || Boolean(column))
}

function toNumber(value: unknown): number | null {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof number === 'number' && Number.isFinite(number) ? number : null
}

// A count reads the total of the rows, whatever column it comes with: it sends no `__count`.
export async function fetchIndicatorValue(config: PluginConfig, { resource_id, column, aggregate, filters }: IndicatorQuery): Promise<number | null> {
  const aggregatedColumn = aggregateNeedsColumn(aggregate) ? column : null
  // Without a column, the total of a one-row page is a row count, never a sum.
  if (!aggregatedColumn && aggregateNeedsColumn(aggregate)) return null
  const response = await fetchTabularData(config, {
    resourceId: resource_id,
    page: 1,
    pageSize: 1,
    filters: filters ?? undefined,
    aggregation: aggregatedColumn ? { column: aggregatedColumn, type: aggregate } : undefined,
  })
  return toNumber(aggregatedColumn ? response.data[0]?.[`${aggregatedColumn}__${aggregate}`] : response.meta.total)
}

// Two decimals for large values, three significant digits for small ones: 0.0042 must not read 0, nor -0.004 read -0.
const VALUE_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 2, maximumSignificantDigits: 3, roundingPriority: 'morePrecision', signDisplay: 'negative' }

export function indicatorValueParts(value: number, locale: string, unit: string | null, unitPosition: UnitPosition | null): Array<string> {
  return unitParts(new Intl.NumberFormat(locale, VALUE_FORMAT).format(value), unit, unitPosition)
}

/** An indicator without its owner, privacy or extras: what the assistant creates too. */
export type IndicatorDraft = Pick<Indicator, 'title' | 'description' | 'content'>

// Field by field: an indicator from the assistant may carry keys the form does not know.
export function indicatorDraftToForm({ title, description, content }: IndicatorDraft): IndicatorDraftForm {
  return {
    title,
    description,
    resource_id: content.resource_id,
    // A count counts the rows: a column sent with it, by the assistant for instance, is dropped.
    column: aggregateNeedsColumn(content.aggregate) ? content.column : null,
    aggregate: content.aggregate,
    filters: copyFilter(content.filters),
    unit: content.unit ?? '',
    unit_position: content.unit_position ?? 'suffix',
  }
}

export function toIndicatorApi(form: IndicatorForm): IndicatorForApi {
  return {
    ...form.owned,
    title: form.title,
    description: form.description,
    private: form.private,
    extras: form.extras,
    content: {
      class: 'Indicator',
      resource_id: form.resource_id,
      column: form.column,
      aggregate: form.aggregate,
      filters: form.filters ?? null,
      unit: normalizeUnit(form.unit),
      unit_position: form.unit_position ?? null,
    },
  }
}
