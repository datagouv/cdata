import type { PluginConfig } from '../config'
import type { GenericFilter, Indicator, IndicatorContent, IndicatorForApi, IndicatorForm, UnitPosition } from '../types/visualizations'
import { aggregateNeedsColumn, fetchTabularData } from './tabularApi'
import { normalizeUnit, unitParts } from './visualizations'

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

// A count without column sends no `__count`: api-tabular would build `"".count()`, a database error.
export async function fetchIndicatorValue(config: PluginConfig, { resource_id, column, aggregate, filters }: IndicatorQuery): Promise<number | null> {
  // Without a column, the total of a one-row page is a row count, never a sum.
  if (!column && aggregateNeedsColumn(aggregate)) return null
  const response = await fetchTabularData(config, {
    resourceId: resource_id,
    page: 1,
    pageSize: 1,
    filters: filters ?? undefined,
    aggregation: column ? { column, type: aggregate } : undefined,
  })
  return toNumber(column ? response.data[0]?.[`${column}__${aggregate}`] : response.meta.total)
}

export function indicatorValueParts(value: number, locale: string, unit: string | null, unitPosition: UnitPosition | null): Array<string> {
  return unitParts(new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value), unit, unitPosition)
}

export function toIndicatorForm(indicator: Indicator): IndicatorForm {
  const content = indicator.content
  return {
    title: indicator.title,
    description: indicator.description,
    private: indicator.private,
    owned: indicator.organization ? { organization: indicator.organization.id, owner: null } : { owner: indicator.owner.id, organization: null },
    extras: indicator.extras,
    resource_id: content.resource_id,
    column: content.column,
    aggregate: content.aggregate,
    filters: content.filters ? JSON.parse(JSON.stringify(content.filters)) as GenericFilter : null,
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
