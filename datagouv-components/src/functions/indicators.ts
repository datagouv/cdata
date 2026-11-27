import type { PluginConfig } from '../config'
import type { GenericFilter, Indicator, IndicatorForApi, IndicatorForm, UnitPosition } from '../types/visualizations'
import { fetchTabularData } from './tabularApi'

type IndicatorQuery = Pick<Indicator, 'resource_id' | 'column' | 'aggregate' | 'filters'>

// Unit, position and title are left out: changing them must not refetch the value.
export function indicatorDataKey({ resource_id, column, aggregate, filters }: IndicatorQuery): string {
  return JSON.stringify({ resource_id, column, aggregate, filters })
}

export function isIndicatorComplete({ resource_id, column, aggregate }: Pick<Indicator, 'resource_id' | 'column' | 'aggregate'>): boolean {
  return Boolean(resource_id) && (aggregate === 'count' || Boolean(column?.trim()))
}

function toNumber(value: unknown): number | null {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof number === 'number' && Number.isFinite(number) ? number : null
}

// A count without column sends no `__count`: api-tabular would build `"".count()`, a database error.
export async function fetchIndicatorValue(config: PluginConfig, { resource_id, column: rawColumn, aggregate, filters }: IndicatorQuery): Promise<number | null> {
  const column = rawColumn?.trim() || null
  // Without a column, the total of a one-row page is a row count, never a sum.
  if (!column && aggregate !== 'count') return null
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
  const formatted = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)
  const trimmedUnit = unit?.trim()
  if (!trimmedUnit) return [formatted]
  return unitPosition === 'prefix' ? [trimmedUnit, formatted] : [formatted, trimmedUnit]
}

export function toIndicatorForm(indicator: Indicator): IndicatorForm {
  return {
    title: indicator.title,
    description: indicator.description,
    private: indicator.private,
    owned: indicator.organization ? { organization: indicator.organization.id, owner: null } : { owner: indicator.owner.id, organization: null },
    extras: indicator.extras,
    resource_id: indicator.resource_id,
    column: indicator.column?.trim() || null,
    aggregate: indicator.aggregate,
    filters: indicator.filters ? JSON.parse(JSON.stringify(indicator.filters)) as GenericFilter : null,
    unit: indicator.unit ?? '',
    unit_position: indicator.unit_position ?? 'suffix',
  }
}

export function toIndicatorApi(form: IndicatorForm): IndicatorForApi {
  return {
    class: 'Indicator',
    ...form.owned,
    title: form.title,
    description: form.description,
    private: form.private,
    extras: form.extras,
    resource_id: form.resource_id,
    column: form.column?.trim() || null,
    aggregate: form.aggregate,
    filters: form.filters ?? null,
    unit: form.unit.trim() || null,
    unit_position: form.unit_position ?? null,
  }
}
