import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchIndicatorValue,
  indicatorDataKey,
  indicatorDraftToForm,
  indicatorValueParts,
  isIndicatorComplete,
  toIndicatorApi,
} from '~/datagouv-components/src/functions/indicators'
import { TabularApiError, type TabularDataResponse } from '~/datagouv-components/src/functions/tabularApi'
import type { PluginConfig } from '~/datagouv-components/src/config'
import type { Filter, Indicator, IndicatorContent, IndicatorForm } from '~/datagouv-components/src/types/visualizations'

const { ofetchMock } = vi.hoisted(() => ({ ofetchMock: vi.fn() }))
vi.mock('ofetch', () => ({ ofetch: ofetchMock }))

const config = { tabularApiUrl: 'https://tabular.example.com' } as PluginConfig
const bretagne: Filter = { _cls: 'Filter', column: 'region', condition: 'exact', value: 'Bretagne' }

function response(data: TabularDataResponse['data'], { total }: { total?: number } = {}): TabularDataResponse {
  return {
    data,
    links: { profile: '', swagger: '', next: null, prev: null },
    meta: { page: 1, page_size: 1, ...(total === undefined ? {} : { total }) },
  }
}

describe('fetchIndicatorValue', () => {
  afterEach(() => ofetchMock.mockReset())

  it('sums a column over the filtered resource', async () => {
    ofetchMock.mockResolvedValue(response([{ 'Nb. habitants__sum': 1200 }]))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: 'Nb. habitants', aggregate: 'sum', filters: bretagne })).toBe(1200)
    expect(String(ofetchMock.mock.calls[0]![0])).toBe('https://tabular.example.com/api/resources/r/data/?page=1&page_size=1&Nb.%2520habitants__sum&region__exact=Bretagne')
  })

  it('counts rows from the total, without aggregation', async () => {
    ofetchMock.mockResolvedValue(response([{ __id: 1 }], { total: 42 }))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: null, aggregate: 'count', filters: bretagne })).toBe(42)
    const url = String(ofetchMock.mock.calls[0]![0])
    expect(url).toBe('https://tabular.example.com/api/resources/r/data/?page=1&page_size=1&region__exact=Bretagne')
  })

  it('counts the rows of a count stored with a column, without aggregation', async () => {
    ofetchMock.mockResolvedValue(response([{ __id: 1 }], { total: 42 }))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: 'code', aggregate: 'count', filters: null })).toBe(42)
    expect(String(ofetchMock.mock.calls[0]![0])).toBe('https://tabular.example.com/api/resources/r/data/?page=1&page_size=1')
  })

  it('reads a numeric string', async () => {
    ofetchMock.mockResolvedValue(response([{ x__avg: '12.5' }]))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: 'x', aggregate: 'avg', filters: null })).toBe(12.5)
  })

  it('returns null when no row matches', async () => {
    ofetchMock.mockResolvedValueOnce(response([{ x__sum: null }]))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: 'x', aggregate: 'sum', filters: null })).toBeNull()
    ofetchMock.mockResolvedValueOnce(response([]))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: 'x', aggregate: 'sum', filters: null })).toBeNull()
    ofetchMock.mockResolvedValueOnce(response([{ __id: 1 }]))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: null, aggregate: 'count', filters: null })).toBeNull()
  })

  it.each([
    ['an empty string', ''],
    ['a blank string', '  '],
    ['text', 'abc'],
    ['an infinite number', Infinity],
  ])('returns null for %s', async (_name, value) => {
    ofetchMock.mockResolvedValue(response([{ x__sum: value }]))
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: 'x', aggregate: 'sum', filters: null })).toBeNull()
  })

  it.each(['sum', 'avg', 'min', 'max'] as const)('returns null without a request for %s without column', async (aggregate) => {
    expect(await fetchIndicatorValue(config, { resource_id: 'r', column: null, aggregate, filters: null })).toBeNull()
    expect(ofetchMock).not.toHaveBeenCalled()
  })

  it('rejects with the tabular error', async () => {
    ofetchMock.mockRejectedValue({
      statusCode: 403,
      data: { errors: [{ title: 'Unauthorized parameters', detail: 'Aggregation parameters `sum` are not allowed for resource \'r\'' }] },
    })
    const error = await fetchIndicatorValue(config, { resource_id: 'r', column: 'x', aggregate: 'sum', filters: null }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(TabularApiError)
    expect((error as TabularApiError).reason.kind).toBe('forbidden_aggregation')
  })
})

describe('indicatorValueParts', () => {
  it('formats in the locale with two decimals at most, then the suffix unit', () => {
    expect(indicatorValueParts(1234567.891, 'fr', '€', 'suffix')).toEqual(['1\u202F234\u202F567,89', '€'])
    expect(indicatorValueParts(1234.5, 'fr', 'logements', 'suffix')).toEqual(['1\u202F234,5', 'logements'])
  })

  it('keeps three significant digits of a value below one hundredth, without a -0', () => {
    expect(indicatorValueParts(0.0042, 'fr', null, null)).toEqual(['0,0042'])
    expect(indicatorValueParts(-0.004, 'fr', null, null)).toEqual(['-0,004'])
    expect(indicatorValueParts(-0.0001, 'fr', null, null)).toEqual(['-0,0001'])
    expect(indicatorValueParts(0.0042, 'en', null, null)).toEqual(['0.0042'])
    expect(indicatorValueParts(-0.004, 'en', null, null)).toEqual(['-0.004'])
  })

  it('rounds to two decimals in fr and en', () => {
    expect(indicatorValueParts(1234.567, 'fr', null, null)).toEqual(['1\u202F234,57'])
    expect(indicatorValueParts(1234.567, 'en', null, null)).toEqual(['1,234.57'])
    expect(indicatorValueParts(0.5, 'fr', null, null)).toEqual(['0,5'])
    expect(indicatorValueParts(0.5, 'en', null, null)).toEqual(['0.5'])
  })

  it('writes whole numbers without decimals in fr and en', () => {
    expect(indicatorValueParts(12, 'fr', null, null)).toEqual(['12'])
    expect(indicatorValueParts(12, 'en', null, null)).toEqual(['12'])
    expect(indicatorValueParts(1000000, 'fr', null, null)).toEqual(['1\u202F000\u202F000'])
    expect(indicatorValueParts(1000000, 'en', null, null)).toEqual(['1,000,000'])
  })

  it('writes a negative zero as 0', () => {
    expect(indicatorValueParts(-0, 'fr', null, null)).toEqual(['0'])
  })

  it('puts a prefix unit first', () => {
    expect(indicatorValueParts(12.5, 'fr', '≈', 'prefix')).toEqual(['≈', '12,5'])
    expect(indicatorValueParts(1234.5, 'fr', '€', 'prefix')).toEqual(['€', '1\u202F234,5'])
  })

  it('defaults to a suffix', () => {
    expect(indicatorValueParts(3, 'fr', 'kg', null)).toEqual(['3', 'kg'])
  })

  it('gives the number alone without a unit', () => {
    expect(indicatorValueParts(0, 'fr', '  ', 'suffix')).toEqual(['0'])
    expect(indicatorValueParts(5, 'fr', null, 'suffix')).toEqual(['5'])
    expect(indicatorValueParts(3, 'fr', null, null)).toEqual(['3'])
  })
})

type IndicatorOverrides = Partial<Omit<Indicator, 'content'>> & Partial<Omit<IndicatorContent, 'class'>>

const CONTENT_KEYS = ['resource_id', 'column', 'aggregate', 'filters', 'unit', 'unit_position'] as const

function indicatorFixture(overrides: IndicatorOverrides = {}): Indicator {
  const contentOverrides = Object.fromEntries(Object.entries(overrides).filter(([key]) => (CONTENT_KEYS as ReadonlyArray<string>).includes(key)))
  const fieldOverrides = Object.fromEntries(Object.entries(overrides).filter(([key]) => !(CONTENT_KEYS as ReadonlyArray<string>).includes(key)))
  return {
    id: 'i1',
    title: 'Habitants',
    slug: 'habitants',
    description: 'desc',
    private: false,
    created_at: '',
    last_modified: '',
    deleted_at: null,
    image: null,
    uri: '',
    page: '',
    extras: { a: 1 },
    permissions: { delete: true, edit: true, read: true },
    metrics: { views: 0 },
    organization: { id: 'o' },
    owner: null,
    content: {
      class: 'Indicator',
      resource_id: 'r',
      column: 'x',
      aggregate: 'sum',
      filters: bretagne,
      unit: '€',
      unit_position: 'prefix',
      ...contentOverrides,
    },
    ...fieldOverrides,
  } as unknown as Indicator
}

describe('toIndicatorApi', () => {
  const form: IndicatorForm = {
    title: 'T',
    description: 'D',
    private: false,
    extras: {},
    owned: { organization: null, owner: 'u' },
    resource_id: 'r',
    column: null,
    aggregate: 'count',
    filters: null,
    unit: ' € ',
    unit_position: 'suffix',
  }

  it('sends the class in the content, the owner, the column as chosen and a trimmed unit', () => {
    const api = toIndicatorApi({ ...form, column: 'x', aggregate: 'sum' })
    expect(api).toMatchObject({ owner: 'u', organization: null, content: { class: 'Indicator', unit: '€', column: 'x', aggregate: 'sum' } })
    expect(api).not.toHaveProperty('class')
    expect(toIndicatorApi({ ...form, unit: '' }).content.unit).toBeNull()
    expect(toIndicatorApi(form).content.column).toBeNull()
  })

  it('sends a missing unit position as null, like a chart', () => {
    expect(toIndicatorApi({ ...form, unit_position: null }).content.unit_position).toBeNull()
    expect(toIndicatorApi({ ...form, unit_position: 'prefix' }).content.unit_position).toBe('prefix')
  })

  it('round-trips the content of an indicator through its draft form', () => {
    const draft = indicatorDraftToForm(indicatorFixture())
    expect(toIndicatorApi({ ...draft, private: false, owned: { organization: 'o', owner: null }, extras: {} }).content).toEqual({
      class: 'Indicator',
      resource_id: 'r',
      column: 'x',
      aggregate: 'sum',
      filters: bretagne,
      unit: '€',
      unit_position: 'prefix',
    })
  })
})

describe('indicatorDraftToForm', () => {
  it('fills a form for an indicator without optional fields', () => {
    const form = indicatorDraftToForm(indicatorFixture({ column: null, unit: null, unit_position: null, filters: null }))
    expect(form).toMatchObject({ column: null, unit: '', unit_position: 'suffix', filters: null })
  })

  it('reads the form fields of an indicator from the assistant, its own copy of the filter and no unknown key', () => {
    const content = { class: 'Indicator', resource_id: 'r', column: 'x', aggregate: 'sum', filters: bretagne, unit: null, unit_position: null, extra: 'ignored' } as IndicatorContent
    const form = indicatorDraftToForm({ title: 'T', description: 'D', content })
    expect(form).toEqual({ title: 'T', description: 'D', resource_id: 'r', column: 'x', aggregate: 'sum', filters: bretagne, unit: '', unit_position: 'suffix' })
    expect(form.filters).not.toBe(bretagne)
  })

  it('drops the column of a count, which counts the rows', () => {
    const content = { class: 'Indicator', resource_id: 'r', column: 'x', aggregate: 'count', filters: null, unit: null, unit_position: null } as IndicatorContent
    expect(indicatorDraftToForm({ title: 'T', description: 'D', content }).column).toBeNull()
  })
})

describe('isIndicatorComplete', () => {
  it('tells an incomplete indicator', () => {
    expect(isIndicatorComplete({ resource_id: '', column: 'x', aggregate: 'sum' })).toBe(false)
    expect(isIndicatorComplete({ resource_id: 'r', column: null, aggregate: 'sum' })).toBe(false)
    expect(isIndicatorComplete({ resource_id: 'r', column: null, aggregate: 'count' })).toBe(true)
    expect(isIndicatorComplete({ resource_id: 'r', column: 'x', aggregate: 'max' })).toBe(true)
  })
})

describe('indicatorDataKey', () => {
  const filter = (value: string): Filter => ({ _cls: 'Filter', column: 'region', condition: 'exact', value })

  it('differs when the resource, column, aggregate or filters change', () => {
    const reference = indicatorDataKey({ resource_id: 'r', column: 'x', aggregate: 'sum', filters: filter('a') })
    expect(indicatorDataKey({ resource_id: 's', column: 'x', aggregate: 'sum', filters: filter('a') })).not.toBe(reference)
    expect(indicatorDataKey({ resource_id: 'r', column: 'y', aggregate: 'sum', filters: filter('a') })).not.toBe(reference)
    expect(indicatorDataKey({ resource_id: 'r', column: 'x', aggregate: 'avg', filters: filter('a') })).not.toBe(reference)
    expect(indicatorDataKey({ resource_id: 'r', column: 'x', aggregate: 'sum', filters: filter('b') })).not.toBe(reference)
    expect(indicatorDataKey({ resource_id: 'r', column: 'x', aggregate: 'sum', filters: null })).not.toBe(reference)
  })

  it('is equal for two indicators that differ only by unit, position or title', () => {
    const a = indicatorFixture({ title: 'A', unit: '€', unit_position: 'prefix', filters: filter('a') })
    const b = indicatorFixture({ title: 'B', unit: 'kg', unit_position: 'suffix', filters: filter('a') })
    expect(indicatorDataKey(a.content)).toBe(indicatorDataKey(b.content))
  })
})
