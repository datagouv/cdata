import { describe, expect, it } from 'vitest'
import { CHART_PAGE_SIZE, chartDataKey, chartRequestSortDirection, firstDrawnSeriesIndex, groupsBeyondPage, requestedSeriesOf, seriesColumnX } from '~/datagouv-components/src/functions/chartData'
import type { ChartForApi } from '~/datagouv-components/src/types/visualizations'

const chart = {
  title: 'T',
  description: '',
  private: false,
  extras: {},
  content: {
    class: 'Chart',
    x_axis: { column_x: 'dep', type: 'discrete', sort_x_by: null, sort_x_direction: null },
    y_axis: { label: null, min: null, max: null, unit: null, unit_position: null },
    series: [{ type: 'line', column_y: 'n', aggregate_y: 'max', resource_id: 'r1', column_x_name_override: null, filters: null }],
  },
} as unknown as ChartForApi

describe('chartDataKey', () => {
  it('ignores presentation fields', () => {
    const other = structuredClone(chart)
    other.title = 'Other'
    other.content.series[0]!.type = 'histogram'
    other.content.y_axis!.unit = '%'
    other.content.x_axis.sort_x_by = 'axis_y'
    expect(chartDataKey(other)).toBe(chartDataKey(chart))
  })

  it('changes with data fields', () => {
    const other = structuredClone(chart)
    other.content.series[0]!.aggregate_y = 'sum'
    expect(chartDataKey(other)).not.toBe(chartDataKey(chart))
    const another = structuredClone(chart)
    another.content.x_axis.column_x = 'region'
    expect(chartDataKey(another)).not.toBe(chartDataKey(chart))
  })

  it('changes with the request sort direction only', () => {
    const yDesc = structuredClone(chart)
    yDesc.content.x_axis.sort_x_by = 'axis_y'
    yDesc.content.x_axis.sort_x_direction = 'desc'
    const yAsc = structuredClone(yDesc)
    yAsc.content.x_axis.sort_x_direction = 'asc'
    expect(chartDataKey(yAsc)).toBe(chartDataKey(yDesc))
    const xDesc = structuredClone(yDesc)
    xDesc.content.x_axis.sort_x_by = 'axis_x'
    expect(chartDataKey(xDesc)).not.toBe(chartDataKey(yDesc))
  })
})

describe('chartRequestSortDirection', () => {
  it('follows a descending X sort', () => {
    const other = structuredClone(chart)
    other.content.x_axis.sort_x_by = 'axis_x'
    other.content.x_axis.sort_x_direction = 'desc'
    expect(chartRequestSortDirection(other)).toBe('desc')
  })

  it('is ascending in every other case', () => {
    const cases: Array<[ChartForApi['content']['x_axis']['sort_x_by'], ChartForApi['content']['x_axis']['sort_x_direction']]> = [
      ['axis_x', 'asc'], ['axis_y', 'desc'], ['axis_y', 'asc'], [null, null],
    ]
    for (const [by, direction] of cases) {
      const other = structuredClone(chart)
      other.content.x_axis.sort_x_by = by
      other.content.x_axis.sort_x_direction = direction
      expect(chartRequestSortDirection(other)).toBe('asc')
    }
  })
})

describe('groupsBeyondPage', () => {
  const full = CHART_PAGE_SIZE
  const next = 'https://tabular.example.com/api/resources/r/data/?page=2&page_size=50'

  it('knows a page that is not full holds every group', () => {
    expect(groupsBeyondPage({ rowCount: full - 1, aggregated: true, next })).toBe(false)
    expect(groupsBeyondPage({ rowCount: full - 1, aggregated: false, total: 926, next })).toBe(false)
  })

  it('reads the row count of a raw series from the total of its response', () => {
    expect(groupsBeyondPage({ rowCount: full, aggregated: false, total: full + 1, next })).toBe(true)
    expect(groupsBeyondPage({ rowCount: full, aggregated: false, total: full, next })).toBe(false)
  })

  // api-tabular sends no total for an aggregate, and a next link only when a group is left
  it('reads the groups left of an aggregated series from its next link', () => {
    expect(groupsBeyondPage({ rowCount: full, aggregated: true, next: null })).toBe(false)
    expect(groupsBeyondPage({ rowCount: full, aggregated: true })).toBe(false)
    expect(groupsBeyondPage({ rowCount: full, aggregated: true, next })).toBe(true)
  })
})

describe('firstDrawnSeriesIndex', () => {
  const serie = chart.content.series[0]!
  const allColumns = () => true

  it('skips the series without a Y column or a resource', () => {
    expect(firstDrawnSeriesIndex({ ...chart.content, series: [{ ...serie, column_y: '' }, { ...serie, resource_id: '' }, serie] }, allColumns)).toBe(2)
  })

  it('skips a series whose resource has no columns', () => {
    const failed = { ...serie, resource_id: 'failed' }
    expect(firstDrawnSeriesIndex({ ...chart.content, series: [failed, serie] }, id => id !== 'failed')).toBe(1)
  })

  // As the viewer, which requests nothing without a chart X column.
  it('gives -1 without a chart X column, whatever a series X override', () => {
    const noX = { ...chart.content, x_axis: { ...chart.content.x_axis, column_x: '' } }
    expect(firstDrawnSeriesIndex({ ...noX, series: [serie, { ...serie, column_x_name_override: 'region' }] }, allColumns)).toBe(-1)
  })

  it('gives -1 when no series can be drawn', () => {
    expect(firstDrawnSeriesIndex({ ...chart.content, series: [{ ...serie, column_y: '' }] }, allColumns)).toBe(-1)
    expect(firstDrawnSeriesIndex({ ...chart.content, series: [] }, allColumns)).toBe(-1)
  })
})

describe('requestedSeriesOf', () => {
  const serie = chart.content.series[0]!

  it('keeps the drawn series with their place in the chart', () => {
    const undrawn = { ...serie, column_y: '' }
    expect(requestedSeriesOf({ ...chart.content, series: [undrawn, serie] })).toEqual([{ serie, index: 1 }])
  })

  it('gives none without an X column, even with an override', () => {
    expect(requestedSeriesOf({ x_axis: { column_x: '' }, series: [{ ...serie, column_x_name_override: 'region' }] })).toEqual([])
  })
})

describe('seriesColumnX', () => {
  it('reads the X column override of a series, else the chart X column', () => {
    expect(seriesColumnX({ column_x_name_override: 'region' }, 'dep')).toBe('region')
    expect(seriesColumnX({ column_x_name_override: null }, 'dep')).toBe('dep')
  })
})
