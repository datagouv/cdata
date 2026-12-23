import { describe, expect, it } from 'vitest'
import { buildColumnsFromProfile, chartDraftToForm, chartTypeDescription, defaultXColumn, formatYAxisValue, hasMixedSeries, isCircularType, toChartApi } from '~/datagouv-components/src/functions/charts'
import type { ChartDraft } from '~/datagouv-components/src/functions/charts'
import type { Chart, ChartForm, GenericFilter } from '~/datagouv-components/src/types/visualizations'
import type { TabularProfile } from '~/datagouv-components/src/components/TabularExplorer/types'
import type { TranslationFunction } from '~/datagouv-components/src/composables/useTranslation'

const baseChart = {
  title: 'Mon graphique',
  description: 'desc',
  private: false,
  organization: { id: 'org-1' },
  owner: null,
  content: {
    class: 'Chart',
    x_axis: { column_x: 'annee', type: 'categorical', sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: null },
    y_axis: { label: 'Total', min: 0, max: 100, unit: '€', unit_position: 'suffix' },
    series: [{ type: 'bar', column_y: 'montant', aggregate_y: 'sum', filters: null }],
  },
  extras: {},
} as unknown as Chart

/** `baseChart` with some of its content replaced. */
function withContent(content: Record<string, unknown>): Chart {
  return { ...baseChart, content: { ...baseChart.content, ...content } } as unknown as Chart
}

/** The form of `chart`, with the producer of `baseChart`. */
function toForm(chart: Chart): ChartForm {
  return { ...chartDraftToForm(chart), private: false, owned: { organization: 'org-1', owner: null }, extras: {} }
}

describe('chartDraftToForm / toChartApi', () => {
  it('gives a chart stored without a Y axis the default Y axis of the form', () => {
    const defaults = { label: '', min: null, max: null, unit: '', unit_position: 'suffix' }
    expect(chartDraftToForm(withContent({ y_axis: undefined })).y_axis).toEqual(defaults)
    expect(chartDraftToForm(withContent({ y_axis: null })).y_axis).toEqual(defaults)
  })

  it('reads a series stored without type or Y column as an untyped series with an empty column', () => {
    const form = chartDraftToForm(withContent({ series: [{ aggregate_y: null, resource_id: 'r', column_x_name_override: null, filters: null }] }))
    expect(form.series[0]).toMatchObject({ type: null, column_y: '' })
    expect(form.chart_type).toBeNull()
  })

  it('sends the Chart class in the content', () => {
    const api = toChartApi(toForm(baseChart))
    expect(api.content.class).toBe('Chart')
    expect(api).not.toHaveProperty('class')
  })

  it('encodes the sort as a combined string and decodes it back', () => {
    const form = toForm(baseChart)
    expect(form.x_axis.sort_combined).toEqual('axis_x-asc')

    const api = toChartApi(form)
    expect(api.content.x_axis.sort_x_by).toEqual('axis_x')
    expect(api.content.x_axis.sort_x_direction).toEqual('asc')
  })

  it('round-trips the absence of sort as null', () => {
    const chart = withContent({ x_axis: { ...baseChart.content.x_axis, sort_x_by: null, sort_x_direction: null } })
    const form = toForm(chart)
    expect(form.x_axis.sort_combined).toEqual('')

    const api = toChartApi(form)
    expect(api.content.x_axis.sort_x_by).toBeNull()
    expect(api.content.x_axis.sort_x_direction).toBeNull()
  })

  it('sends an empty or blank unit as null, a unit trimmed', () => {
    const form = toForm(baseChart)
    expect(toChartApi({ ...form, y_axis: { ...form.y_axis, unit: '' } }).content.y_axis!.unit).toBeNull()
    expect(toChartApi({ ...form, y_axis: { ...form.y_axis, unit: '  ' } }).content.y_axis!.unit).toBeNull()
    expect(toChartApi({ ...form, y_axis: { ...form.y_axis, unit: ' € ' } }).content.y_axis!.unit).toBe('€')
  })

  it('sends the producer of the form', () => {
    expect(toChartApi(toForm(baseChart))).toMatchObject({ organization: 'org-1', owner: null })
    expect(toChartApi({ ...toForm(baseChart), owned: { organization: null, owner: 'user-1' } })).toMatchObject({ organization: null, owner: 'user-1' })
  })

  it('round-trips grouped filters through the form', () => {
    const filters = {
      _cls: 'AndFilters',
      filters: [
        { _cls: 'Filter', column: 'region', condition: 'exact', value: 'Bretagne' },
        { _cls: 'OrFilters', filters: [
          { _cls: 'Filter', column: 'annee', condition: 'exact', value: '2020' },
          { _cls: 'Filter', column: 'annee', condition: 'exact', value: '2021' },
        ] },
      ],
    } as const
    const chart = withContent({
      series: [{ type: 'bar', column_y: 'montant', aggregate_y: 'sum', filters }],
    })

    const form = toForm(chart)
    expect(form.filter).toEqual(filters)

    const api = toChartApi(form)
    expect(api.content.series[0].filters).toEqual(filters)
  })

  it('round-trips a count aggregation', () => {
    const chart = withContent({
      x_axis: { ...baseChart.content.x_axis, column_x: 'region' },
      series: [{ type: 'bar', column_y: 'region', aggregate_y: 'count', filters: null }],
    })

    const form = toForm(chart)
    expect(form.series[0].aggregate_y).toEqual('count')
    expect(form.series[0].column_y).toEqual('region')

    const api = toChartApi(form)
    expect(api.content.series[0].aggregate_y).toEqual('count')
    expect(api.content.series[0].column_y).toEqual('region')
  })

  it('preserves an empty aggregate as null in the API payload', () => {
    const chart = withContent({
      series: [{ type: 'bar', column_y: 'montant', aggregate_y: null, filters: null }],
    })

    const form = toForm(chart)
    expect(form.series[0].aggregate_y).toEqual('')

    const api = toChartApi(form)
    expect(api.content.series[0].aggregate_y).toBeNull()
  })

  it('keeps x_axis.limit through the form round trip', () => {
    const chart = withContent({ x_axis: { ...baseChart.content.x_axis, limit: 12 } })
    const form = toForm(chart)
    expect(form.x_axis.limit).toEqual(12)
    expect(toChartApi(form).content.x_axis.limit).toEqual(12)
  })

  it('sends a null limit when the chart has none', () => {
    const chart = withContent({ x_axis: { column_x: 'annee', type: 'discrete', sort_x_by: null, sort_x_direction: null } })
    const form = toForm(chart)
    expect(form.x_axis.limit).toBeNull()
    expect(toChartApi(form).content.x_axis.limit).toBeNull()
  })

  it('sends no filter once the filter of a filtered chart is removed in the form', () => {
    const filter = { _cls: 'Filter', column: 'region', condition: 'exact', value: 'Bretagne' } as const
    const chart = withContent({
      series: [{ type: 'bar', column_y: 'montant', aggregate_y: 'sum', filters: filter }],
    })
    const form = toForm(chart)
    form.filter = null
    expect(toChartApi(form).content.series[0].filters).toBeNull()
  })

  it('applies the chart type and the form filter to every series', () => {
    const own = { _cls: 'Filter', column: 'a', condition: 'exact', value: '1' } as const
    const shared = { _cls: 'Filter', column: 'b', condition: 'exact', value: '2' } as const
    const chart = withContent({
      series: [
        { type: 'bar', column_y: 'm', aggregate_y: 'sum', filters: shared },
        { type: 'bar', column_y: 'n', aggregate_y: 'sum', filters: null },
        { type: 'bar', column_y: 'o', aggregate_y: 'sum', filters: own },
      ],
    })
    const form = toForm(chart)
    form.chart_type = 'line'
    const api = toChartApi(form)
    expect(api.content.series.map(s => s.type)).toEqual(['line', 'line', 'line'])
    expect(api.content.series[0].filters).toEqual(shared)
    expect(api.content.series[1].filters).toEqual(shared)
    expect(api.content.series[2].filters).toEqual(shared)
  })
})

describe('chartDraftToForm', () => {
  const filter: GenericFilter = { _cls: 'Filter', column: 'region', condition: 'exact', value: 'Bretagne' }
  const content: ChartDraft['content'] = {
    class: 'Chart',
    x_axis: { column_x: 'region', type: 'discrete', sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 5 },
    y_axis: { label: null, min: null, max: 10, unit: null, unit_position: null },
    series: [
      { type: 'line', column_y: 'montant', aggregate_y: 'sum', resource_id: 'res-1', column_x_name_override: null, filters: filter },
      { type: 'line', column_y: 'departement', aggregate_y: 'count', resource_id: 'res-1', column_x_name_override: null, filters: null },
    ],
  }
  const draft = (changes: Partial<ChartDraft['content']> = {}): ChartDraft => ({
    title: 'Mon graphique',
    description: 'desc',
    content: { ...content, ...changes },
  })

  it('converts the chart draft to the form fields', () => {
    expect(chartDraftToForm(draft())).toEqual({
      title: 'Mon graphique',
      description: 'desc',
      x_axis: { column_x: 'region', type: 'discrete', limit: 5, sort_combined: 'axis_y-desc' },
      y_axis: { label: '', min: null, max: 10, unit: '', unit_position: 'suffix' },
      series: [
        { type: 'line', column_y: 'montant', aggregate_y: 'sum', resource_id: 'res-1', column_x_name_override: null, filters: filter },
        // The form counts the X column: a count series is pointed at it.
        { type: 'line', column_y: 'region', aggregate_y: 'count', resource_id: 'res-1', column_x_name_override: null, filters: null },
      ],
      chart_type: 'line',
      filter,
    })
  })

  it('maps a missing aggregate to the empty select value and a missing sort to none', () => {
    const form = chartDraftToForm(draft({
      x_axis: { ...content.x_axis, sort_x_by: null, sort_x_direction: null },
      series: [{ ...content.series[0]!, aggregate_y: null }],
    }))
    expect(form.series[0]!.aggregate_y).toBe('')
    expect(form.x_axis.sort_combined).toBe('')
  })

  it('gives the form its own objects', () => {
    const form = chartDraftToForm(draft())
    expect(form.filter).not.toBe(filter)
    expect(form.series[0]).not.toBe(content.series[0])
  })

  // A series coming from the assistant may carry more than the form knows.
  it('copies only the known series fields', () => {
    const extra = { ...content.series[0]!, id: 'serie-1', color: 'red' } as unknown as ChartDraft['content']['series'][number]
    expect(Object.keys(chartDraftToForm(draft({ series: [extra] })).series[0]!).sort())
      .toEqual(['aggregate_y', 'column_x_name_override', 'column_y', 'filters', 'resource_id', 'type'])
  })

  it('has no chart type without a series', () => {
    expect(chartDraftToForm(draft({ series: [] })).chart_type).toBeNull()
  })
})

describe('hasMixedSeries', () => {
  const filter: GenericFilter = { _cls: 'Filter', column: 'region', condition: 'exact', value: 'Bretagne' }
  const serie = { type: 'line', filters: filter } as const

  it('accepts series of one type and one filter, like the assistant creates', () => {
    expect(hasMixedSeries({ series: [] })).toBe(false)
    expect(hasMixedSeries({ series: [serie] })).toBe(false)
    expect(hasMixedSeries({ series: [serie, { ...serie, filters: { ...filter } }] })).toBe(false)
  })

  it('tells series of another type or filter, that the form would overwrite', () => {
    expect(hasMixedSeries({ series: [serie, { ...serie, type: 'histogram' }] })).toBe(true)
    expect(hasMixedSeries({ series: [serie, { ...serie, filters: null }] })).toBe(true)
    expect(hasMixedSeries({ series: [serie, { ...serie, filters: { ...filter, value: 'Normandie' } }] })).toBe(true)
  })

  it('reads the series of a loaded form, which keep their own', () => {
    const chart = withContent({ series: [{ ...serie, column_y: 'm' }, { ...serie, column_y: 'n', type: 'histogram' }] })
    expect(hasMixedSeries(chartDraftToForm(chart))).toBe(true)
  })
})

describe('buildColumnsFromProfile', () => {
  const profile: { profile: TabularProfile } = {
    profile: {
      header: ['year', 'rate', 'label', 'created_at'],
      columns: {
        year: { score: 1, format: 'int', python_type: 'int' },
        rate: { score: 1, format: 'float', python_type: 'float' },
        label: { score: 1, format: 'string', python_type: 'string' },
        created_at: { score: 1, format: 'date', python_type: 'date' },
      },
      formats: {},
      profile: {
        year: { tops: [], nb_distinct: 6, nb_missing_values: 0, min: '2018', max: '2023' },
        rate: { tops: [], nb_distinct: 10, nb_missing_values: 0, min: 0, max: 49.5 },
        label: { tops: [], nb_distinct: 3, nb_missing_values: 0 },
        created_at: { tops: [], nb_distinct: 5, nb_missing_values: 0, min: '2018-01-01T00:00:00.000Z', max: '2023-12-31T23:59:59.000Z' },
      },
      encoding: 'utf-8',
      separator: ',',
      categorical: ['label'],
      total_lines: 100,
      nb_duplicates: 0,
      columns_fields: {},
      columns_labels: {},
      header_row_idx: 0,
      heading_columns: 0,
      trailing_columns: 0,
    },
  }

  it('includes normalized min/max from the profile', () => {
    const columns = buildColumnsFromProfile(profile)
    expect(columns).toEqual([
      { name: 'year', type: 'number', min: 2018, max: 2023, values: 6 },
      { name: 'rate', type: 'number', min: 0, max: 49.5, values: 10 },
      { name: 'label', type: 'categorical', values: 3 },
      { name: 'created_at', type: 'date', min: new Date('2018-01-01T00:00:00.000Z').getTime(), max: new Date('2023-12-31T23:59:59.000Z').getTime(), values: 5 },
    ])
  })

  it('leaves out the row id column of api-tabular, so no picker or count sees it', () => {
    const withRowId = { profile: { ...profile.profile, header: ['__id', ...profile.profile.header], columns: { ...profile.profile.columns, __id: { score: 1, format: 'int', python_type: 'int' } } } } as { profile: TabularProfile }
    expect(buildColumnsFromProfile(withRowId).map(column => column.name)).toEqual(['year', 'rate', 'label', 'created_at'])
  })

  it('counts a missing value as one more value', () => {
    const withMissing: { profile: TabularProfile } = {
      profile: { ...profile.profile, profile: { ...profile.profile.profile, label: { tops: [], nb_distinct: 3, nb_missing_values: 7 } } },
    }
    expect(buildColumnsFromProfile(withMissing).find(column => column.name === 'label')?.values).toBe(4)
  })

  it('does not trust a count of 0, which the profile gives when it did not count', () => {
    const uncounted: { profile: TabularProfile } = {
      profile: { ...profile.profile, profile: { ...profile.profile.profile, label: { tops: [], nb_distinct: 0, nb_missing_values: 0 } } },
    }
    expect(buildColumnsFromProfile(uncounted).find(column => column.name === 'label')?.values).toBeUndefined()
  })

  it('keeps a year column stored as an integer as a number', () => {
    const yearFormatProfile: { profile: TabularProfile } = {
      profile: {
        ...profile.profile,
        columns: {
          ...profile.profile.columns,
          year: { score: 1, format: 'year', python_type: 'int' },
        },
      },
    }
    const columns = buildColumnsFromProfile(yearFormatProfile)
    expect(columns.find(c => c.name === 'year')).toMatchObject({ name: 'year', type: 'number', min: 2018, max: 2023 })
  })

  // api-tabular stores it as text: a sum or an average of it fails ("function sum(character varying) does not exist").
  it('does not make a number of a year column stored as text', () => {
    const textYearProfile: { profile: TabularProfile } = {
      profile: {
        ...profile.profile,
        columns: {
          ...profile.profile.columns,
          year: { score: 1, format: 'year', python_type: 'string' },
        },
      },
    }
    expect(buildColumnsFromProfile(textYearProfile).find(c => c.name === 'year')?.type).toBe('text')
    const categorical = { profile: { ...textYearProfile.profile, categorical: ['label', 'year'] } }
    expect(buildColumnsFromProfile(categorical).find(c => c.name === 'year')?.type).toBe('categorical')
  })

  it('drops non-numeric min/max values', () => {
    const invalidProfile: { profile: TabularProfile } = {
      profile: {
        ...profile.profile,
        profile: {
          ...profile.profile.profile,
          year: { tops: [], nb_distinct: 6, nb_missing_values: 0, min: 'not-a-number', max: '2023' },
        },
      },
    }
    const columns = buildColumnsFromProfile(invalidProfile)
    const yearColumn = columns.find(c => c.name === 'year')
    expect(yearColumn).toMatchObject({ name: 'year', type: 'number', min: undefined, max: 2023 })
  })

  it('returns undefined min/max for date columns when the profile does not provide them', () => {
    const profileWithoutDateBounds: { profile: TabularProfile } = {
      profile: {
        ...profile.profile,
        profile: {
          ...profile.profile.profile,
          created_at: { tops: [], nb_distinct: 5, nb_missing_values: 0 },
        },
      },
    }
    const columns = buildColumnsFromProfile(profileWithoutDateBounds)
    const createdAtColumn = columns.find(c => c.name === 'created_at')
    expect(createdAtColumn).toMatchObject({ name: 'created_at', type: 'date', min: undefined, max: undefined })
  })

  // Non-CSV resources (parquet…) are indexed without csv-detective: the profile
  // only carries the column names, their types and the row count.
  it('builds columns from a profile without csv-detective output', () => {
    const parquetProfile: { profile: TabularProfile } = {
      profile: {
        header: profile.profile.header,
        columns: profile.profile.columns,
        total_lines: profile.profile.total_lines,
      },
    }
    const columns = buildColumnsFromProfile(parquetProfile)
    expect(columns).toEqual([
      { name: 'year', type: 'number', min: undefined, max: undefined },
      { name: 'rate', type: 'number', min: undefined, max: undefined },
      { name: 'label', type: 'text', min: undefined, max: undefined },
      { name: 'created_at', type: 'date', min: undefined, max: undefined },
    ])
  })
})

describe('formatYAxisValue', () => {
  // Intl puts a no-break space between the number and the compact suffix.
  const NBSP = '\u00A0'

  it('gives distinct fractional ticks distinct labels with a decimal comma', () => {
    const labels = [0, 0.2, 0.4, 0.6, 0.8, 1].map(v => formatYAxisValue(v, 'fr', { unit: null, unit_position: null }))

    expect(labels).toEqual(['0', '0,2', '0,4', '0,6', '0,8', '1'])
  })

  it('abbreviates thousands and millions the French way', () => {
    const format = (v: number) => formatYAxisValue(v, 'fr', { unit: null, unit_position: null })

    expect(format(12000)).toBe(`12${NBSP}k`)
    expect(format(1250000)).toBe(`1,25${NBSP}M`)
    expect(format(-3500000)).toBe(`-3,5${NBSP}M`)
  })

  it('keeps distinct close ticks distinct once abbreviated', () => {
    const labels = [1200000, 1220000, 1240000].map(v => formatYAxisValue(v, 'fr', { unit: null, unit_position: null }))

    expect(new Set(labels).size).toBe(3)
  })

  it('does not abbreviate values below a thousand', () => {
    expect(formatYAxisValue(999, 'fr', { unit: null, unit_position: null })).toBe('999')
  })

  it('puts the unit after the value by default, joined by a no-break space like an indicator', () => {
    expect(formatYAxisValue(2.5, 'fr', { unit: 'kg', unit_position: null })).toBe(`2,5${NBSP}kg`)
  })

  it('puts a prefix unit before the value', () => {
    expect(formatYAxisValue(1500, 'fr', { unit: '€', unit_position: 'prefix' })).toBe(`€${NBSP}1,5${NBSP}k`)
  })

  it('shows no unit for a blank one', () => {
    expect(formatYAxisValue(2.5, 'fr', { unit: ' ', unit_position: 'prefix' })).toBe('2,5')
  })
})

describe('defaultXColumn', () => {
  it('skips the columns with more values than a chart fetches, so the default chart is not truncated', () => {
    expect(defaultXColumn([
      { name: 'id', type: 'categorical', values: 1806 },
      { name: 'region', type: 'categorical', values: 18 },
    ])?.name).toBe('region')
  })

  it('falls back to the first column when none fits, or when the profile gives no counts', () => {
    expect(defaultXColumn([
      { name: 'id', type: 'categorical', values: 1806 },
      { name: 'label', type: 'categorical' },
    ])?.name).toBe('id')
  })
})

describe('chart types', () => {
  it('tells the circular chart types apart', () => {
    expect(isCircularType('pie')).toBe(true)
    expect(isCircularType('donut')).toBe(true)
    for (const type of ['line', 'histogram', 'area', null, undefined] as const) expect(isCircularType(type)).toBe(false)
  })

  it('describes each chart type', () => {
    const t: TranslationFunction = key => key
    expect((['line', 'histogram', 'area', 'pie', 'donut'] as const).map(type => chartTypeDescription(type, t)))
      .toEqual(['en courbes', 'en barres', 'en aires', 'en camembert', 'en donut'])
  })
})
