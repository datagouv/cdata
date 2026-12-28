import { describe, expect, it } from 'vitest'
import type { Chart, ChartDraft, ChartForApi, ColumnDefinition, DataSeriesForm, Filter, Indicator, IndicatorDraft, TranslationFunction } from '@datagouv/components-next'
import { defaultXColumn, hasMixedSeries } from '~/datagouv-components/src/functions/charts'
import { activeForm, addSeries, applyAssistantResult, assistantVisualization, awaitsNewResourceColumns, chooseResource, draftForApi, draftsFrom, fitDraftToColumns, newDrafts, removeSeries, setChartType, setColumnX, setProducer, switchClass } from '~/utils/visualizationDrafts'
import type { VisualizationDrafts } from '~/utils/visualizationDrafts'
import type { ChartChanges, VisualizationToolResult } from '~/utils/assistant'

const t: TranslationFunction = key => key

const COLUMNS: Array<ColumnDefinition> = [
  { name: 'nom_region', type: 'text' },
  { name: 'Nombre de logements', type: 'number' },
]

const OTHER_RESOURCE_COLUMNS: Array<ColumnDefinition> = [
  { name: 'nom_region', type: 'text' },
  { name: 'population', type: 'number' },
]

const bretagne: Filter = { _cls: 'Filter', column: 'nom_region', condition: 'exact', value: 'Bretagne' }

function serie(overrides: Partial<DataSeriesForm> = {}): DataSeriesForm {
  return { type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'max', resource_id: 'r1', filters: null, column_x_name_override: null, ...overrides }
}

function chartDrafts(series: Array<DataSeriesForm>): VisualizationDrafts {
  const drafts = newDrafts({ organization: null, owner: 'u' }, t)
  drafts.resourceId = 'r1'
  drafts.indicator.resource_id = 'r1'
  Object.assign(drafts.chart, {
    title: 'Logements',
    description: 'Par région',
    filter: structuredClone(bretagne),
    x_axis: { column_x: 'nom_region', type: 'discrete', limit: 5, sort_combined: 'axis_y-desc' },
    y_axis: { label: 'Logements', min: 0, max: null, unit: '', unit_position: 'suffix' },
    chart_type: 'line',
    series,
  })
  return drafts
}

function indicatorDrafts(overrides: Partial<VisualizationDrafts['indicator']> = {}): VisualizationDrafts {
  const drafts = newDrafts({ organization: null, owner: 'u' }, t)
  drafts.class = 'Indicator'
  drafts.resourceId = 'r1'
  Object.assign(drafts.indicator, { resource_id: 'r1', aggregate: 'count', column: null, ...overrides })
  return drafts
}

const stored = {
  title: 'T',
  description: 'D',
  private: true,
  organization: { id: 'o' },
  owner: null,
  extras: {},
}

function storedChart(series: Chart['content']['series']): Chart {
  return {
    ...stored,
    content: {
      class: 'Chart',
      x_axis: { column_x: 'nom_region', type: 'discrete', sort_x_by: null, sort_x_direction: null, limit: null },
      y_axis: { label: null, min: null, max: null, unit: null, unit_position: null },
      series,
    },
  } as unknown as Chart
}

function storedIndicator(content: Partial<Indicator['content']> = {}): Indicator {
  return {
    ...stored,
    content: { class: 'Indicator', resource_id: 'r1', column: null, aggregate: 'count', filters: null, unit: null, unit_position: null, ...content },
  } as unknown as Indicator
}

describe('switchClass', () => {
  it('changes nothing when switching to the active class', () => {
    const drafts = chartDrafts([serie()])
    const before = structuredClone(drafts)
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts).toEqual(before)
  })

  it('keeps source, filters, title, description and calculation from chart to indicator', () => {
    const drafts = chartDrafts([serie()])
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(drafts.class).toBe('Indicator')
    expect(drafts.indicator.aggregate).toBe('max')
    expect(drafts.indicator.column).toBe('Nombre de logements')
    expect(drafts.indicator.filters).toEqual(drafts.chart.filter)
    expect(drafts.indicator.filters).not.toBe(drafts.chart.filter)
    expect(drafts.indicator.resource_id).toBe(drafts.resourceId)
    expect(drafts.indicator.title).toBe('Logements')
    expect(drafts.indicator.description).toBe('Par région')
  })

  it('turns raw values into a row count', () => {
    const drafts = chartDrafts([serie({ aggregate_y: null })])
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(drafts.indicator.aggregate).toBe('count')
    expect(drafts.indicator.column).toBeNull()
  })

  it('turns a chart count into a row count without column', () => {
    const drafts = chartDrafts([serie({ column_y: 'nom_region', aggregate_y: 'count' })])
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(drafts.indicator.aggregate).toBe('count')
    expect(drafts.indicator.column).toBeNull()
  })

  it('turns an indicator count into a count series on the X column', () => {
    const drafts = indicatorDrafts()
    drafts.chart.x_axis.column_x = 'nom_region'
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'count', column_y: 'nom_region', resource_id: 'r1' })
  })

  it('gives the default X column to an indicator turned into a chart without X', () => {
    const drafts = indicatorDrafts({ aggregate: 'sum', column: 'Nombre de logements' })
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.x_axis.column_x).toBe(defaultXColumn(COLUMNS)!.name)
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: 'Nombre de logements' })
  })

  it('finds the chart again after a round trip, its first series following the indicator', () => {
    const drafts = chartDrafts([serie(), serie({ column_y: 'nom_region', aggregate_y: null, resource_id: 'r2' })])
    const before = structuredClone(drafts.chart)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    drafts.indicator.aggregate = 'sum'
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.x_axis).toEqual(before.x_axis)
    expect(drafts.chart.series.slice(1)).toEqual(before.series.slice(1))
    expect(drafts.chart.chart_type).toBe(before.chart_type)
    expect(drafts.chart.y_axis).toEqual(before.y_axis)
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: 'Nombre de logements' })
  })

  it('finds series 2 and 3 of a chart of 3 series intact after a round trip, even on a column the profile lacks', () => {
    const drafts = chartDrafts([serie(), serie({ column_y: 'nom_region', aggregate_y: null }), serie({ column_y: 'colonne_absente', aggregate_y: 'sum' })])
    const before = structuredClone(drafts.chart.series)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.series).toEqual(before)
  })

  it('keeps the series moved to another resource across a round trip made before its columns arrive', () => {
    const drafts = chartDrafts([serie({ aggregate_y: 'count', column_y: 'nom_region' }), serie({ column_y: 'colonne_absente', aggregate_y: 'sum' })])
    chooseResource(drafts, 'r3')
    switchClass(drafts, 'Indicator', null, t)
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    switchClass(drafts, 'Chart', OTHER_RESOURCE_COLUMNS, t)
    expect(drafts.chart.series.map(({ aggregate_y, column_y }) => [aggregate_y, column_y])).toEqual([['count', 'nom_region'], ['sum', '']])
    expect(drafts.chart.series.map(({ resource_id }) => resource_id)).toEqual(['r3', 'r3'])
  })

  it('keeps every column while the columns are unknown', () => {
    const drafts = indicatorDrafts({ aggregate: 'sum', column: 'colonne_absente' })
    switchClass(drafts, 'Chart', null, t)
    expect(drafts.chart.x_axis.column_x).toBe('')
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: 'colonne_absente' })
    switchClass(drafts, 'Indicator', null, t)
    expect(drafts.indicator.column).toBe('colonne_absente')
  })

  it('keeps the unit and its position across a switch', () => {
    const drafts = chartDrafts([serie()])
    drafts.chart.y_axis.unit = 'doses'
    drafts.chart.y_axis.unit_position = 'prefix'
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(drafts.indicator.unit).toBe('doses')
    expect(drafts.indicator.unit_position).toBe('prefix')
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.y_axis.unit).toBe('doses')
    expect(drafts.chart.y_axis.unit_position).toBe('prefix')
    switchClass(drafts, 'Indicator', COLUMNS, t)
    drafts.indicator.unit = ''
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.y_axis.unit).toBe('')
  })

  it('swaps the default title only while untouched', () => {
    const drafts = newDrafts({ organization: null, owner: 'u' }, t)
    switchClass(drafts, 'Indicator', null, t)
    expect(drafts.indicator.title).toBe('Mon indicateur')
    switchClass(drafts, 'Chart', null, t)
    expect(drafts.chart.title).toBe('Mon graphique')
    drafts.chart.title = 'Logements'
    switchClass(drafts, 'Indicator', null, t)
    expect(drafts.indicator.title).toBe('Logements')
  })

  it('sends the producer, the privacy and the extras of the visualization with either type', () => {
    const drafts = draftsFrom({ ...storedIndicator(), extras: { keep: 'me' } }, t)
    expect(draftForApi(drafts)).toMatchObject({ organization: 'o', owner: null, private: true, extras: { keep: 'me' } })
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(draftForApi(drafts)).toMatchObject({ organization: 'o', owner: null, private: true, extras: { keep: 'me' } })
  })

  it('finds an indicator count intact after a round trip through Chart, counting the rows', () => {
    const drafts = indicatorDrafts({ title: 'Nombre de communes' })
    switchClass(drafts, 'Chart', COLUMNS, t)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(draftForApi(drafts).content).toMatchObject({ aggregate: 'count', column: null })
    expect(drafts.indicator.title).toBe('Nombre de communes')
  })

  it('drops an indicator column the resource lacks once the columns are known', () => {
    const drafts = chartDrafts([serie({ column_y: 'colonne_absente', aggregate_y: 'sum' })])
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(drafts.indicator.column).toBeNull()
  })

  it('finds a raw-values chart intact after a round trip through Indicator', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: null, resource_id: 'r1', filters: null, column_x_name_override: null }]), t)
    const before = draftForApi(drafts)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(draftForApi(drafts)).toEqual(before)
  })

  it('finds a first series on a column its profile lacks intact after a round trip, its columns arriving on Indicator', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'colonne_absente', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null }]), t)
    const before = draftForApi(drafts)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(draftForApi(drafts)).toEqual(before)
    switchClass(drafts, 'Indicator', null, t)
    fitDraftToColumns(drafts, COLUMNS)
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(draftForApi(drafts)).toEqual(before)
  })

  it('keeps the calculation of an incomplete indicator turned into a chart, its column left to choose', () => {
    const drafts = indicatorDrafts({ aggregate: 'sum', column: null })
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: '' })
  })

  it('switches back and forth on a saved chart, which finds its stored content again', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', filters: bretagne, column_x_name_override: null }]), t)
    const before = draftForApi(drafts)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    expect(draftForApi(drafts).content).toMatchObject({ class: 'Indicator', resource_id: 'r1', aggregate: 'sum', column: 'Nombre de logements', filters: bretagne })
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(draftForApi(drafts)).toEqual(before)
  })

  it('does not wait for the columns of an opened chart turned into an indicator, yet checks its column once they arrive', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'colonne_absente', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null }]), t)
    switchClass(drafts, 'Indicator', null, t)
    expect(awaitsNewResourceColumns(drafts)).toBe(false)
    expect(drafts.indicator.column).toBe('colonne_absente')
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.indicator.column).toBeNull()
  })

  it('does not wait for the columns of an opened indicator turned into a chart', () => {
    const drafts = draftsFrom(storedIndicator({ aggregate: 'sum', column: 'Nombre de logements' }), t)
    switchClass(drafts, 'Chart', null, t)
    expect(awaitsNewResourceColumns(drafts)).toBe(false)
  })

  it('still waits for the columns of a resource chosen before a switch to Indicator', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null }]), t)
    chooseResource(drafts, 'r3')
    switchClass(drafts, 'Indicator', null, t)
    expect(awaitsNewResourceColumns(drafts)).toBe(true)
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(awaitsNewResourceColumns(drafts)).toBe(false)
  })

  it('still waits for the columns of a resource chosen before a switch to Chart', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null }]), t)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    chooseResource(drafts, 'r3')
    switchClass(drafts, 'Chart', null, t)
    expect(awaitsNewResourceColumns(drafts)).toBe(true)
  })
})

describe('chooseResource', () => {
  it('moves the series reading the previous resource', () => {
    const drafts = chartDrafts([serie(), serie({ resource_id: 'r2' })])
    chooseResource(drafts, 'r3')
    expect(drafts.chart.series.map(({ resource_id }) => resource_id)).toEqual(['r3', 'r2'])
    expect(drafts.indicator.resource_id).toBe('r3')
    expect(drafts.resourceId).toBe('r3')
  })

  it('keeps the series when the dataset change empties the resource', () => {
    const drafts = chartDrafts([serie(), serie({ resource_id: 'r2' })])
    const before = structuredClone(drafts.chart.series)
    chooseResource(drafts, '')
    expect(drafts.chart.series).toEqual(before)
    expect(drafts.resourceId).toBe('')
  })

  it('gives a chart without series a default series on the chosen resource', () => {
    const drafts = newDrafts({ organization: null, owner: 'u' }, t)
    chooseResource(drafts, 'r1')
    expect(drafts.chart.series).toEqual([{ type: 'histogram', column_y: '', aggregate_y: 'count', resource_id: 'r1', filters: null, column_x_name_override: null }])
  })

  it('still drops the columns the chosen resource lacks when it is chosen again before they arrive', () => {
    const drafts = chartDrafts([serie({ column_y: 'colonne_absente', aggregate_y: null })])
    chooseResource(drafts, 'r3')
    chooseResource(drafts, 'r3')
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(drafts.chart.series[0]!.column_y).toBe('')
  })
})

describe('fitDraftToColumns', () => {
  it('keeps the columns of an opened chart that its profile lacks', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: 'colonne_absente', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: 'autre_absente' }]), t)
    drafts.chart.x_axis.column_x = 'x_absente'
    const before = structuredClone(drafts.chart)
    fitDraftToColumns(drafts, COLUMNS)
    fitDraftToColumns(drafts, [])
    expect(drafts.chart).toEqual(before)
  })

  it('drops only the columns of the moved series that the chosen resource lacks, once', () => {
    const drafts = chartDrafts([serie({ column_y: 'colonne_absente', aggregate_y: null, column_x_name_override: 'absente' }), serie({ column_y: 'autre_absente', aggregate_y: 'sum', resource_id: 'r2' })])
    chooseResource(drafts, 'r3')
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(drafts.chart.series[0]).toMatchObject({ column_y: '', aggregate_y: null, column_x_name_override: null })
    expect(drafts.chart.series[1]!.column_y).toBe('autre_absente')
    drafts.chart.series[0]!.column_y = 'colonne_absente'
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(drafts.chart.series[0]!.column_y).toBe('colonne_absente')
  })

  it('clears the X column the chosen resource lacks, then gives the default one', () => {
    const drafts = chartDrafts([serie()])
    drafts.chart.x_axis.column_x = 'x_absente'
    chooseResource(drafts, 'r3')
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(drafts.chart.x_axis.column_x).toBe(defaultXColumn(OTHER_RESOURCE_COLUMNS)!.name)
  })

  it('makes the default series of a new chart count the rows of the X column', () => {
    const drafts = newDrafts({ organization: null, owner: 'u' }, t)
    chooseResource(drafts, 'r1')
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'count', column_y: drafts.chart.x_axis.column_x })
  })

  it('gives the X column to every count series of the resource that has none, never to those of another resource', () => {
    const drafts = chartDrafts([serie({ column_y: '', aggregate_y: 'count' }), serie({ column_y: '', aggregate_y: 'count', resource_id: 'r2' })])
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.chart.series.map(({ aggregate_y, column_y }) => [aggregate_y, column_y])).toEqual([['count', 'nom_region'], ['count', '']])
  })

  it('leaves a raw values, sum, average, minimum or maximum series without column for the user to choose it', () => {
    const drafts = chartDrafts([serie({ column_y: '', aggregate_y: null }), serie({ column_y: '', aggregate_y: 'sum' }), serie({ column_y: '', aggregate_y: 'avg' }), serie({ column_y: '', aggregate_y: 'min' }), serie({ column_y: '', aggregate_y: 'max' })])
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.chart.series.map(({ aggregate_y, column_y }) => [aggregate_y, column_y])).toEqual([[null, ''], ['sum', ''], ['avg', ''], ['min', ''], ['max', '']])
  })

  it('keeps the column of an opened indicator that its profile lacks or that does not suit its calculation', () => {
    for (const content of [{ aggregate: 'sum', column: 'colonne_absente' }, { aggregate: 'avg', column: 'nom_region' }] as const) {
      const drafts = draftsFrom(storedIndicator(content), t)
      fitDraftToColumns(drafts, COLUMNS)
      expect(draftForApi(drafts).content).toMatchObject(content)
    }
  })

  it('drops the indicator column that a resource the user chose lacks, even chosen again before its columns arrive', () => {
    const drafts = draftsFrom(storedIndicator({ aggregate: 'sum', column: 'Nombre de logements' }), t)
    chooseResource(drafts, 'r3')
    chooseResource(drafts, 'r3')
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(drafts.indicator.column).toBeNull()
  })

  it('keeps the column of an opened indicator when its resource is chosen again before the columns of another arrive', () => {
    const drafts = draftsFrom(storedIndicator({ aggregate: 'sum', column: 'colonne_absente' }), t)
    chooseResource(drafts, 'r2')
    chooseResource(drafts, 'r1')
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.indicator.column).toBe('colonne_absente')
    chooseResource(drafts, 'r2')
    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS)
    expect(drafts.indicator.column).toBeNull()
  })

  it('opens an indicator count without the column it was stored with', () => {
    const drafts = draftsFrom(storedIndicator({ aggregate: 'count', column: 'nom_region' }), t)
    expect(draftForApi(drafts).content).toMatchObject({ aggregate: 'count', column: null })
  })

  it('keeps the indicator column when the resource chosen is the one already used', () => {
    const drafts = draftsFrom(storedIndicator({ aggregate: 'sum', column: 'colonne_absente' }), t)
    chooseResource(drafts, 'r1')
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.indicator.column).toBe('colonne_absente')
  })

  it('keeps the draft as it is while the columns are unknown', () => {
    const drafts = chartDrafts([serie({ column_y: '' })])
    chooseResource(drafts, 'r3')
    const before = structuredClone(drafts)
    fitDraftToColumns(drafts, null)
    expect(drafts).toEqual(before)
  })
})

describe('setColumnX', () => {
  it('keeps every count series on the new X column, and leaves the others', () => {
    const drafts = chartDrafts([serie({ aggregate_y: 'count', column_y: 'nom_region' }), serie(), serie({ aggregate_y: 'count', column_y: 'nom_region' })])

    setColumnX(drafts.chart, { name: 'Nombre de logements', type: 'number' })

    expect(drafts.chart.series.map(s => [s.aggregate_y, s.column_y])).toEqual([['count', 'Nombre de logements'], ['max', 'Nombre de logements'], ['count', 'Nombre de logements']])
    expect(drafts.chart.x_axis.type).toBe('continuous')
    expect(drafts.chart.x_axis.sort_combined).toBe('axis_y-desc')
    expect(drafts.chart.chart_type).toBe('line')
  })

  it('draws a date X column as a line sorted by date', () => {
    const drafts = chartDrafts([serie()])
    drafts.chart.chart_type = 'histogram'

    setColumnX(drafts.chart, { name: 'jour', type: 'date' })

    expect(drafts.chart.x_axis).toMatchObject({ column_x: 'jour', type: 'continuous', sort_combined: 'axis_x-asc' })
    expect(drafts.chart.chart_type).toBe('line')
  })

  it('keeps an area chart on a date X column', () => {
    const drafts = chartDrafts([serie()])
    drafts.chart.chart_type = 'area'

    setColumnX(drafts.chart, { name: 'jour', type: 'date' })

    expect(drafts.chart.chart_type).toBe('area')
    expect(drafts.chart.x_axis.type).toBe('continuous')
  })

  it('clears the X column of the count series too', () => {
    const drafts = chartDrafts([serie({ aggregate_y: 'count', column_y: 'nom_region' })])

    setColumnX(drafts.chart, null)

    expect(drafts.chart.x_axis).toMatchObject({ column_x: '', type: 'discrete' })
    expect(drafts.chart.series[0]!.column_y).toBe('')
  })
})

describe('the count series of an opened chart', () => {
  it('opening a count series with column_y null gives the X column', () => {
    const drafts = draftsFrom(storedChart([{ type: 'histogram', column_y: null, aggregate_y: 'count', resource_id: 'r1', filters: null, column_x_name_override: null } as unknown as Chart['content']['series'][number]]), t)

    expect(drafts.chart.series[0]!.column_y).toBe('nom_region')
  })

  it('follows the default X column picked after a resource change drops the previous one', () => {
    const drafts = chartDrafts([serie({ aggregate_y: 'count', column_y: 'nom_region' })])
    chooseResource(drafts, 'r2')

    fitDraftToColumns(drafts, OTHER_RESOURCE_COLUMNS.filter(column => column.name !== 'nom_region'))

    expect(drafts.chart.x_axis.column_x).toBe('population')
    expect(drafts.chart.series[0]!.column_y).toBe('population')
  })
})

describe('setProducer', () => {
  it('sets the producer that either type sends', () => {
    const drafts = newDrafts({ organization: null, owner: 'u' }, t)
    setProducer(drafts, { organization: { id: 'o' }, owner: null } as Parameters<typeof setProducer>[1])
    expect(draftForApi(drafts)).toMatchObject({ organization: 'o', owner: null })
    drafts.class = 'Indicator'
    expect(draftForApi(drafts)).toMatchObject({ organization: 'o', owner: null })
  })

  it('leaves the producer alone without one', () => {
    const drafts = newDrafts({ organization: null, owner: 'u' }, t)
    setProducer(drafts, null)
    expect(drafts.owned).toEqual({ organization: null, owner: 'u' })
  })
})

describe('newDrafts', () => {
  it('starts on a public chart, with its own copy of the producer and default titles', () => {
    const owned = { organization: null, owner: 'u' }
    const drafts = newDrafts(owned, t)
    expect(drafts).toMatchObject({ class: 'Chart', resourceId: '', private: false, extras: {} })
    expect(drafts.chart.title).toBe('Mon graphique')
    expect(drafts.indicator.title).toBe('Mon indicateur')
    expect(drafts.owned).toEqual(owned)
    expect(drafts.owned).not.toBe(owned)
  })
})

describe('draftsFrom', () => {
  it('reads the class and the resource of a chart from its content, which activeForm and draftForApi follow', () => {
    const chart = storedChart([{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null }])
    const drafts = draftsFrom(chart, t)
    expect(drafts).toMatchObject({ class: 'Chart', resourceId: 'r1', private: true, owned: { organization: 'o', owner: null }, chart: { title: 'T' } })
    expect(drafts.indicator).toMatchObject({ title: 'Mon indicateur', resource_id: 'r1' })
    expect(activeForm(drafts)).toBe(drafts.chart)
    expect(draftForApi(drafts)).toMatchObject({ organization: 'o', title: 'T', content: { class: 'Chart', series: [{ resource_id: 'r1', column_y: 'Nombre de logements' }] } })
  })

  it('reads the class and the resource of an indicator from its content', () => {
    const drafts = draftsFrom(storedIndicator(), t)
    expect(drafts).toMatchObject({ class: 'Indicator', resourceId: 'r1', indicator: { title: 'T', resource_id: 'r1' } })
    expect(drafts.chart.title).toBe('Mon graphique')
    expect(activeForm(drafts)).toBe(drafts.indicator)
    expect(draftForApi(drafts)).toMatchObject({ organization: 'o', content: { class: 'Indicator', resource_id: 'r1', aggregate: 'count' } })
  })

  it('keeps every series of a stored chart, a column its profile lacks included', () => {
    const series: Chart['content']['series'] = [
      { type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null },
      { type: 'histogram', column_y: 'colonne_absente', aggregate_y: 'max', resource_id: 'r2', filters: null, column_x_name_override: null },
    ]
    const drafts = draftsFrom(storedChart(series), t)
    fitDraftToColumns(drafts, COLUMNS)
    expect(draftForApi(drafts).content).toMatchObject({ series })
  })

  it('reads an empty resource from a chart without series', () => {
    expect(draftsFrom(storedChart([]), t).resourceId).toBe('')
  })
})

const createdChart: ChartDraft = {
  title: 'New',
  description: 'New description',
  content: {
    class: 'Chart',
    x_axis: { column_x: 'year', type: 'continuous', sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: 10 },
    y_axis: { label: null, unit: '€', unit_position: 'suffix', min: 0, max: null },
    series: [{ type: 'histogram', column_y: 'amount', aggregate_y: null, resource_id: 'r1', column_x_name_override: null, filters: bretagne }],
  },
}

const createdIndicator: IndicatorDraft = {
  title: 'Logements au total',
  description: 'Somme des logements',
  content: {
    class: 'Indicator',
    resource_id: 'r1',
    column: 'Nombre de logements',
    aggregate: 'sum',
    filters: bretagne,
    unit: 'logements',
    unit_position: 'suffix',
  },
}

const create = (visualization: ChartDraft | IndicatorDraft): VisualizationToolResult => ({ toolCallId: 't', kind: 'create', visualization, value: null })
const update = (changes: Omit<ChartChanges, 'content'> & { content?: Partial<ChartChanges['content']> }): VisualizationToolResult =>
  ({ toolCallId: 't', kind: 'update', patch: { ...changes, content: { class: 'Chart', ...changes.content } } })

describe('applyAssistantResult', () => {
  it('switches to indicator when the assistant creates one, and keeps the chart', () => {
    const drafts = chartDrafts([serie()])
    const chartBefore = structuredClone(drafts.chart)
    expect(applyAssistantResult(drafts, create(createdIndicator), false, COLUMNS)).toBe('applied')
    expect(drafts.class).toBe('Indicator')
    expect(drafts.indicator).toMatchObject({ title: 'Logements au total', column: 'Nombre de logements', aggregate: 'sum', unit: 'logements' })
    expect(drafts.indicator.filters).toEqual(bretagne)
    expect(drafts.indicator.filters).not.toBe(createdIndicator.content.filters)
    expect(drafts.chart).toEqual(chartBefore)
  })

  it('switches to chart when the assistant creates one, and keeps the indicator', () => {
    const drafts = indicatorDrafts({ title: 'Mon chiffre' })
    const indicatorBefore = structuredClone(drafts.indicator)
    expect(applyAssistantResult(drafts, create(createdChart), false, COLUMNS)).toBe('applied')
    expect(drafts.class).toBe('Chart')
    expect(drafts.chart.title).toBe('New')
    expect(drafts.chart.series[0]!.column_y).toBe('amount')
    expect(drafts.indicator).toEqual(indicatorBefore)
  })

  it('switches the type both ways before the first save, keeping its producer and privacy', () => {
    const drafts = indicatorDrafts()
    drafts.private = true
    expect(applyAssistantResult(drafts, create(createdChart), false, COLUMNS)).toBe('applied')
    expect(draftForApi(drafts)).toMatchObject({ owner: 'u', private: true, title: 'New', content: { class: 'Chart' } })
    expect(applyAssistantResult(drafts, create(createdIndicator), false, COLUMNS)).toBe('applied')
    expect(draftForApi(drafts)).toMatchObject({ owner: 'u', private: true, title: 'Logements au total', content: { class: 'Indicator', aggregate: 'sum' } })
  })

  it('leaves a saved visualization unchanged when the assistant creates one of the other class', () => {
    for (const [drafts, visualization] of [[draftsFrom(storedIndicator(), t), createdChart], [draftsFrom(storedChart([{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', filters: null, column_x_name_override: null }]), t), createdIndicator]] as const) {
      const before = structuredClone(drafts)
      expect(applyAssistantResult(drafts, create(visualization), true, COLUMNS)).toBe('other-class')
      expect(drafts).toEqual(before)
    }
  })

  it('replaces a saved visualization by an assistant creation of its own class', () => {
    const drafts = draftsFrom(storedIndicator(), t)
    expect(applyAssistantResult(drafts, create(createdIndicator), true, COLUMNS)).toBe('applied')
    expect(drafts.indicator).toMatchObject({ title: 'Logements au total', aggregate: 'sum' })
  })

  it('replaces the chart content on create, but not the owner, privacy and extras', () => {
    const drafts = chartDrafts([serie()])
    Object.assign(drafts, { private: true, extras: { keep: 'me' } })
    applyAssistantResult(drafts, create(createdChart), false, COLUMNS)
    expect(drafts.chart.title).toBe('New')
    expect(drafts.chart.series[0]!.resource_id).toBe('r1')
    expect(draftForApi(drafts)).toMatchObject({ owner: 'u', organization: null, private: true, extras: { keep: 'me' } })
  })

  it('forgets a pending resource move once the assistant replaces the series', () => {
    const drafts = chartDrafts([serie({ resource_id: 'r0' })])
    chooseResource(drafts, 'r1')
    applyAssistantResult(drafts, create({ ...createdChart, content: { ...createdChart.content, x_axis: { ...createdChart.content.x_axis, column_x: 'x_absente' } } }), false, COLUMNS)
    fitDraftToColumns(drafts, COLUMNS)
    expect(drafts.chart.x_axis.column_x).toBe('x_absente')
    expect(drafts.chart.series[0]!.column_y).toBe('amount')
  })

  it('ignores a result for another resource', () => {
    for (const visualization of [createdChart, createdIndicator]) {
      const drafts = chartDrafts([serie()])
      drafts.resourceId = 'r2'
      const before = structuredClone(drafts)
      expect(applyAssistantResult(drafts, create(visualization), false, COLUMNS)).toBe('other-resource')
      expect(drafts).toEqual(before)
    }
  })

  it('ignores update_chart on an indicator', () => {
    const drafts = indicatorDrafts()
    const before = structuredClone(drafts)
    expect(applyAssistantResult(drafts, update({ title: 'T' }), false, COLUMNS)).toBe('not-a-chart')
    expect(drafts).toEqual(before)
  })

  it('patches only the given fields on update, its type applying to every series', () => {
    const drafts = chartDrafts([serie(), serie({ column_y: 'nom_region', aggregate_y: 'count' })])
    Object.assign(drafts.chart.y_axis, { label: 'old label', min: 1, max: 9, unit: 'kg', unit_position: 'prefix' })
    expect(applyAssistantResult(drafts, update({ title: 'Patched', content: { type: 'histogram', y_axis: { unit: '%', max: null } } }), false, COLUMNS)).toBe('applied')
    expect(drafts.chart.title).toBe('Patched')
    expect(drafts.chart.description).toBe('Par région')
    expect(drafts.chart.y_axis).toEqual({ label: 'old label', min: 1, max: null, unit: '%', unit_position: 'prefix' })
    expect(drafts.chart.x_axis.column_x).toBe('nom_region')
    expect(draftForApi(drafts).content).toMatchObject({ series: [{ type: 'histogram' }, { type: 'histogram' }] })
    applyAssistantResult(drafts, update({ content: { y_axis: { label: null, unit: null } } }), false, COLUMNS)
    expect(drafts.chart.y_axis.label).toBe('')
    expect(drafts.chart.y_axis.unit).toBe('')
  })
})

const savedSeries = (drafts: VisualizationDrafts) => (draftForApi(drafts) as ChartForApi).content.series

describe('a mixed chart, by hasMixedSeries', () => {
  const typed = (...types: Array<'histogram' | 'line'>) => types.map(type => ({ type, column_y: 'Nombre de logements', aggregate_y: 'sum' as const, resource_id: 'r1', filters: null, column_x_name_override: null }))

  it('stays false when a series is added after a switch to a line chart', () => {
    const drafts = draftsFrom(storedChart(typed('histogram')), t)
    drafts.chart.chart_type = 'line'
    addSeries(drafts.chart, drafts.resourceId, COLUMNS)
    expect(hasMixedSeries(drafts.chart)).toBe(false)
    expect(savedSeries(drafts).map(({ type }) => type)).toEqual(['line', 'line'])
  })

  it('stays false when a series is added after the form filter changed', () => {
    const drafts = draftsFrom(storedChart(typed('histogram')), t)
    drafts.chart.filter = structuredClone(bretagne)
    addSeries(drafts.chart, drafts.resourceId, COLUMNS)
    expect(hasMixedSeries(drafts.chart)).toBe(false)
    expect(savedSeries(drafts).map(({ filters }) => filters)).toEqual([bretagne, bretagne])
  })

  it('stays false when the assistant switches a filtered chart with an added series to lines', () => {
    const drafts = draftsFrom(storedChart(typed('histogram').map(serie => ({ ...serie, filters: bretagne }))), t)
    addSeries(drafts.chart, drafts.resourceId, COLUMNS)
    applyAssistantResult(drafts, update({ content: { type: 'line' } }), true, COLUMNS)
    expect(hasMixedSeries(drafts.chart)).toBe(false)
    expect(savedSeries(drafts).map(({ type, filters }) => ({ type, filters }))).toEqual([{ type: 'line', filters: bretagne }, { type: 'line', filters: bretagne }])
  })

  it('survives a round trip through Indicator', () => {
    const drafts = draftsFrom(storedChart(typed('histogram', 'line')), t)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    switchClass(drafts, 'Chart', COLUMNS, t)
    expect(hasMixedSeries(drafts.chart)).toBe(true)
  })

  it('reads the series of a chart the assistant creates', () => {
    const drafts = chartDrafts([serie()])
    const [first] = createdChart.content.series
    const mixedChart = { ...createdChart, content: { ...createdChart.content, series: [first!, { ...first!, type: 'line' as const }] } }
    applyAssistantResult(drafts, create(mixedChart), false, COLUMNS)
    expect(hasMixedSeries(drafts.chart)).toBe(true)
    applyAssistantResult(drafts, create(createdChart), false, COLUMNS)
    expect(hasMixedSeries(drafts.chart)).toBe(false)
  })

  it('stops once the assistant gives the chart one type, unless the filters still differ', () => {
    const byType = draftsFrom(storedChart(typed('histogram', 'line')), t)
    applyAssistantResult(byType, update({ content: { type: 'line' } }), true, COLUMNS)
    expect(hasMixedSeries(byType.chart)).toBe(false)
    expect(savedSeries(byType).map(({ type }) => type)).toEqual(['line', 'line'])

    const byFilter = draftsFrom(storedChart([...typed('histogram'), { ...typed('line')[0]!, filters: bretagne }]), t)
    applyAssistantResult(byFilter, update({ content: { type: 'line' } }), true, COLUMNS)
    expect(hasMixedSeries(byFilter.chart)).toBe(true)
  })
})

describe('removeSeries', () => {
  const histogram = { type: 'histogram' as const, column_y: 'Nombre de logements', aggregate_y: 'sum' as const, resource_id: 'r1', filters: bretagne, column_x_name_override: null }
  const line = { ...histogram, type: 'line' as const, aggregate_y: 'max' as const, filters: null }

  it('unlocks a mixed chart once the series left agree, saving them with their own type and filter', () => {
    const drafts = draftsFrom(storedChart([histogram, line]), t)
    removeSeries(drafts.chart, 0)
    expect(hasMixedSeries(drafts.chart)).toBe(false)
    expect(savedSeries(drafts)).toMatchObject([{ type: 'line', filters: null, aggregate_y: 'max' }])
  })

  it('leaves the form as it is while the series still differ, or on a sound chart', () => {
    const mixed = draftsFrom(storedChart([histogram, line, { ...line, aggregate_y: 'min' }]), t)
    removeSeries(mixed.chart, 1)
    expect(hasMixedSeries(mixed.chart)).toBe(true)
    expect(mixed.chart).toMatchObject({ chart_type: 'histogram', filter: bretagne })

    const sound = chartDrafts([serie(), serie({ aggregate_y: 'min' })])
    const { chart_type, filter } = sound.chart
    removeSeries(sound.chart, 0)
    expect(sound.chart).toMatchObject({ chart_type, filter })
    expect(sound.chart.series).toMatchObject([{ aggregate_y: 'min' }])
  })
})

describe('assistantVisualization', () => {
  it('sends the chart shown, in the shape of the API, without its owner, privacy or extras', () => {
    const drafts = chartDrafts([serie()])
    Object.assign(drafts, { private: true, extras: { secret: 1 } })
    expect(assistantVisualization(drafts, false, () => COLUMNS)).toEqual({
      exists: false,
      title: 'Logements',
      description: 'Par région',
      content: {
        class: 'Chart',
        x_axis: { column_x: 'nom_region', type: 'discrete', sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 5 },
        y_axis: { label: 'Logements', min: 0, max: null, unit: null, unit_position: 'suffix' },
        series: [{ type: 'line', column_y: 'Nombre de logements', aggregate_y: 'max', resource_id: 'r1', filters: bretagne }],
      },
    })
  })

  it('sends the indicator shown, and whether it is saved', () => {
    const drafts = indicatorDrafts({ title: 'Total', description: 'Logements', aggregate: 'sum', column: 'Nombre de logements', unit: 'logements' })
    expect(assistantVisualization(drafts, true, () => COLUMNS)).toEqual({
      exists: true,
      title: 'Total',
      description: 'Logements',
      content: { class: 'Indicator', resource_id: 'r1', column: 'Nombre de logements', aggregate: 'sum', filters: null, unit: 'logements', unit_position: 'suffix' },
    })
  })

  it('sends nothing before the chart can be shown', () => {
    expect(assistantVisualization(newDrafts({ organization: null, owner: 'u' }, t), false, () => COLUMNS)).toBeNull()
  })

  it('sends no chart whose series still requires its Y column, like the editor that cannot publish it', () => {
    const drafts = chartDrafts([serie(), serie({ resource_id: 'r2', aggregate_y: 'sum', column_y: '' })])
    expect(assistantVisualization(drafts, true, id => id === 'r2' ? OTHER_RESOURCE_COLUMNS : COLUMNS)).toBeNull()
  })

  it('sends a chart whose series lacks its Y column while the columns of its resource are unknown', () => {
    const drafts = chartDrafts([serie(), serie({ resource_id: 'r2', aggregate_y: 'sum', column_y: '' })])
    expect(assistantVisualization(drafts, true, id => id === 'r2' ? null : COLUMNS)).toMatchObject({ content: { series: [{ resource_id: 'r1' }, { resource_id: 'r2', column_y: '' }] } })
  })

  // udata refuses update_chart on an indicator only when the context names its class.
  it('sends an indicator still missing its column', () => {
    expect(assistantVisualization(indicatorDrafts({ aggregate: 'sum', column: null }), true, () => COLUMNS)).toMatchObject({ content: { class: 'Indicator', aggregate: 'sum', column: null } })
  })
})

describe('a pie or a donut', () => {
  const sum = () => serie({ aggregate_y: 'sum' })

  it('makes the X axis of a pie discrete', () => {
    const drafts = chartDrafts([sum()])
    drafts.chart.x_axis.type = 'continuous'

    expect(setChartType(drafts, 'pie', COLUMNS)).toBe(true)
    expect(drafts.chart.chart_type).toBe('pie')
    expect(drafts.chart.x_axis.type).toBe('discrete')
  })

  it('refuses a pie to a chart of two series', () => {
    const drafts = chartDrafts([sum(), sum()])

    expect(setChartType(drafts, 'donut', COLUMNS)).toBe(false)
    expect(drafts.chart.chart_type).toBe('line')
  })

  it('refuses a pie to a series of maximums', () => {
    const drafts = chartDrafts([serie({ aggregate_y: 'max' })])

    expect(setChartType(drafts, 'pie', COLUMNS)).toBe(false)
    expect(drafts.chart.chart_type).toBe('line')
  })

  it('gives the X axis back its column type when a pie becomes a line chart', () => {
    const drafts = chartDrafts([sum()])
    const columns = [{ name: 'jour', type: 'date' as const }]
    drafts.chart.x_axis = { ...drafts.chart.x_axis, column_x: 'jour', type: 'continuous' }
    setChartType(drafts, 'pie', columns)

    setChartType(drafts, 'line', columns)

    expect(drafts.chart.x_axis.type).toBe('continuous')
  })

  it('gives the X axis back the type chosen by hand before the pie', () => {
    const drafts = chartDrafts([sum()])
    const columns = [{ name: 'annee', type: 'number' as const }]
    drafts.chart.x_axis = { ...drafts.chart.x_axis, column_x: 'annee', type: 'discrete' }
    setChartType(drafts, 'pie', columns)
    setChartType(drafts, 'donut', columns)

    setChartType(drafts, 'line', columns)

    expect(drafts.chart.x_axis.type).toBe('discrete')
  })

  it('fits the X axis to the column chosen on the pie when leaving it', () => {
    const drafts = chartDrafts([sum()])
    const columns = [{ name: 'jour', type: 'date' as const }]
    setChartType(drafts, 'pie', columns)
    setColumnX(drafts.chart, columns[0]!)

    setChartType(drafts, 'line', columns)

    expect(drafts.chart.x_axis.type).toBe('continuous')
  })

  it('sums the raw values of a series turned into a pie, and keeps raw values chosen back on it', () => {
    const drafts = chartDrafts([serie({ aggregate_y: null })])

    expect(setChartType(drafts, 'donut', COLUMNS)).toBe(true)
    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: 'Nombre de logements' })

    drafts.chart.series[0]!.aggregate_y = null
    setChartType(drafts, 'pie', COLUMNS)
    expect(drafts.chart.series[0]!.aggregate_y).toBeNull()
  })

  it('keeps the count of a series turned into a pie', () => {
    const drafts = chartDrafts([serie({ aggregate_y: 'count', column_y: 'nom_region' })])

    setChartType(drafts, 'pie', COLUMNS)

    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'count', column_y: 'nom_region' })
  })

  it('keeps the X axis of a pie left before its columns are known', () => {
    const drafts = chartDrafts([sum()])
    setChartType(drafts, 'pie', COLUMNS)

    setChartType(drafts, 'line', null)

    expect(drafts.chart.x_axis.type).toBe('discrete')
    expect(drafts.chart.chart_type).toBe('line')
  })

  it('keeps the X axis chosen by hand from a line to a bar chart', () => {
    const drafts = chartDrafts([sum()])
    drafts.chart.x_axis = { ...drafts.chart.x_axis, column_x: 'jour', type: 'discrete' }

    setChartType(drafts, 'histogram', [{ name: 'jour', type: 'date' }])

    expect(drafts.chart.x_axis.type).toBe('discrete')
  })

  it('keeps a pie on a discrete X when a date column is chosen', () => {
    const drafts = chartDrafts([sum()])
    setChartType(drafts, 'pie', COLUMNS)

    setColumnX(drafts.chart, { name: 'jour', type: 'date' })

    expect(drafts.chart.chart_type).toBe('pie')
    expect(drafts.chart.x_axis).toMatchObject({ column_x: 'jour', type: 'discrete', sort_combined: 'axis_x-asc' })
  })

  it('keeps a pie on a discrete X when a numeric default X is filled in', () => {
    const drafts = chartDrafts([sum()])
    setChartType(drafts, 'pie', COLUMNS)
    drafts.chart.x_axis.column_x = ''

    fitDraftToColumns(drafts, [{ name: 'annee', type: 'number', values: 10 }, ...COLUMNS])

    expect(drafts.chart.x_axis).toMatchObject({ column_x: 'annee', type: 'discrete' })
  })

  it('still turns a bar chart on a date column into a line chart', () => {
    const drafts = chartDrafts([sum()])
    setChartType(drafts, 'histogram', COLUMNS)

    setColumnX(drafts.chart, { name: 'jour', type: 'date' })

    expect(drafts.chart.chart_type).toBe('line')
    expect(drafts.chart.x_axis.type).toBe('continuous')
  })

  it('applies a pie the assistant creates', () => {
    const drafts = chartDrafts([sum()])
    const pie: ChartDraft = { ...createdChart, content: { ...createdChart.content, x_axis: { ...createdChart.content.x_axis, type: 'discrete' }, series: [{ ...createdChart.content.series[0]!, type: 'pie' }] } }

    expect(applyAssistantResult(drafts, create(pie), false, COLUMNS)).toBe('applied')
    expect(drafts.chart.chart_type).toBe('pie')
    expect(drafts.chart.x_axis.type).toBe('discrete')
    expect(hasMixedSeries(drafts.chart)).toBe(false)
  })

  it('turns a single series chart into a donut at the assistant’s request', () => {
    const drafts = chartDrafts([sum()])
    drafts.chart.x_axis.type = 'continuous'

    expect(applyAssistantResult(drafts, update({ content: { type: 'donut' } }), false, COLUMNS)).toBe('applied')
    expect(drafts.chart.chart_type).toBe('donut')
    expect(drafts.chart.x_axis.type).toBe('discrete')
    expect(savedSeries(drafts).map(s => s.type)).toEqual(['donut'])
  })

  it('tells the type the assistant asks for is refused to a chart of two series, and applies the rest', () => {
    const drafts = chartDrafts([sum(), sum()])

    expect(applyAssistantResult(drafts, update({ title: 'T', content: { type: 'pie' } }), false, COLUMNS)).toBe('type-refused')
    expect(drafts.chart.chart_type).toBe('line')
    expect(drafts.chart.title).toBe('T')
    expect(drafts.chart.series.map(s => s.type)).toEqual(['histogram', 'histogram'])
  })

  it('turns a pie into a bar chart when its series comes back from an indicator of averages', () => {
    const drafts = chartDrafts([sum()])
    setChartType(drafts, 'pie', COLUMNS)
    switchClass(drafts, 'Indicator', COLUMNS, t)
    drafts.indicator.aggregate = 'avg'

    switchClass(drafts, 'Chart', COLUMNS, t)

    expect(drafts.chart.series[0]!.aggregate_y).toBe('avg')
    expect(drafts.chart.chart_type).toBe('histogram')
    expect(drafts.chart.x_axis.type).toBe('discrete')
  })
})
