// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ChartViewer from '~/datagouv-components/src/components/Chart/ChartViewer.vue'
import { CHART_IMAGE_HEIGHT, CHART_IMAGE_WIDTH, MAX_CHART_SERIES } from '~/datagouv-components/src/functions/charts'
import { CHART_COLORS, LEGEND_GAP, LEGEND_ITEM_HEIGHT, LEGEND_ITEM_WIDTH, LEGEND_PADDING, LEGEND_ROW_STEP, legendHeight, legendRows, pieSliceDecal } from '~/datagouv-components/src/functions/chartStyle'
import { useFormatDate } from '~/datagouv-components/src/functions/dates'
import { useTranslation } from '~/datagouv-components/src/composables/useTranslation'
import type { ChartForApi, ColumnsDefinition, DataSeriesType } from '~/datagouv-components/src/types/visualizations'

const setOptionMock = vi.hoisted(() => vi.fn())
const initMock = vi.hoisted(() => vi.fn())

// Never touch a real canvas under happy-dom: capture the option instead.
vi.mock('echarts', () => ({
  init: initMock,
}))

function fakeInstance() {
  return {
    setOption: setOptionMock,
    dispose: vi.fn(),
    resize: vi.fn(),
    getDataURL: vi.fn(() => 'data:image/png;base64,AAAA'),
  }
}
initMock.mockImplementation(fakeInstance)

// happy-dom has no 2D canvas: labels measure 7 px per character.
vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ font: '', measureText: (text: string) => ({ width: text.length * 7 }) } as unknown as CanvasRenderingContext2D)

// happy-dom lays nothing out: the tests give the container its width as the browser would.
const resizeObservers = vi.hoisted(() => new Set<ResizeObserverCallback>())
vi.stubGlobal('ResizeObserver', class {
  constructor(private callback: ResizeObserverCallback) {}
  observe() { resizeObservers.add(this.callback) }
  disconnect() { resizeObservers.delete(this.callback) }
})
function resizeContainer(width: number) {
  const entry = { contentBoxSize: [{ inlineSize: width, blockSize: 384 }] } as unknown as ResizeObserverEntry
  resizeObservers.forEach(callback => callback([entry], {} as ResizeObserver))
}

const RESOURCE_ID = '847057e0-4c03-4099-85aa-9796fb6003bf'

const COLUMNS: ColumnsDefinition = {
  [RESOURCE_ID]: [
    { name: 'year', type: 'number' },
    { name: 'nb', type: 'number' },
    { name: 'rate', type: 'number' },
  ],
}

const DATA: Record<string, Array<Record<string, unknown>>> = {
  [RESOURCE_ID]: [
    { year: 2020, nb: 3, rate: 1.5 },
    { year: 2021, nb: 5, rate: 2.5 },
  ],
}

type SerieSpec = { column_y: string, type: DataSeriesType }
type XAxisOverrides = Partial<ChartForApi['content']['x_axis']>

function chartConfig(series: Array<SerieSpec>, xAxis: XAxisOverrides = {}): ChartForApi {
  return {
    content: {
      class: 'Chart',
      x_axis: { column_x: 'year', sort_x_by: null, sort_x_direction: null, type: 'discrete', limit: null, ...xAxis },
      y_axis: { label: null, min: null, max: null, unit: null, unit_position: null },
      series: series.map(s => ({
        ...s,
        resource_id: RESOURCE_ID,
        aggregate_y: null,
        column_x_name_override: null,
        filters: null,
      })),
    },
  } as unknown as ChartForApi
}

// The viewer reads the data of each series by its index: give every series the
// rows of the shared resource.
function perSeries(count: number, data: Record<string, Array<Record<string, unknown>>>) {
  return Array.from({ length: count }, () => data[RESOURCE_ID]!)
}

// What ECharts holds: the last option set whole, with the legend layouts merged into it since.
function drawnOption() {
  const calls = setOptionMock.mock.calls
  const whole = calls.findLastIndex(([, options]) => options?.notMerge)
  return calls.slice(whole + 1).reduce((option, [layout]) => ({ ...option, ...layout }), calls[whole]![0])
}

async function mountViewer(
  series: Array<SerieSpec>,
  xAxis: XAxisOverrides = {},
  data: Record<string, Array<Record<string, unknown>>> = DATA,
  columns: ColumnsDefinition = COLUMNS,
  filtered = false,
  moreGroups = false,
) {
  const chart = chartConfig(series, xAxis)
  if (filtered) chart.content.series.forEach(serie => serie.filters = { _cls: 'Filter', column: 'nb', condition: 'greater', value: '0' })
  const wrapper = mount(ChartViewer, {
    props: { chart, series: { data: perSeries(series.length, data), columns }, moreGroups },
  })
  await flushPromises()
  expect(setOptionMock).toHaveBeenCalled()
  return { wrapper, option: drawnOption() }
}

async function capture(...args: Parameters<typeof mountViewer>) {
  const { wrapper, option } = await mountViewer(...args)
  wrapper.unmount()
  return option
}

function manyRows(n: number) {
  return { [RESOURCE_ID]: Array.from({ length: n }, (_, i) => ({ year: 2000 + i, nb: (i * 7) % 11, rate: i })) }
}

describe('ChartViewer limit', () => {
  beforeEach(() => setOptionMock.mockClear())

  it('applies the limit after the sort', async () => {
    const data = { [RESOURCE_ID]: [
      { year: 2020, nb: 3 }, { year: 2021, nb: 9 }, { year: 2022, nb: 1 }, { year: 2023, nb: 7 }, { year: 2024, nb: 5 },
    ] }
    const option = await capture([{ column_y: 'nb', type: 'histogram' }], { sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 3 }, data)

    expect(option.dataset[0].source.map((r: { nb: number }) => r.nb)).toEqual([9, 7, 5])
  })

  it('sorts a count series by its counts', async () => {
    // tabular-api names a count of the X column `<x>__count`.
    const data = { [RESOURCE_ID]: [
      { year: 2020, year__count: 2 }, { year: 2021, year__count: 8 }, { year: 2022, year__count: 5 },
    ] }
    const chart = chartConfig([{ column_y: 'year', type: 'histogram' }], { sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 2 })
    chart.content.series[0]!.aggregate_y = 'count'
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: perSeries(1, data), columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    expect(option.dataset[0].source.map((r: { year: number }) => r.year)).toEqual([2021, 2022])
  })

  it('keeps every value when the limit exceeds the groups', async () => {
    const option = await capture([{ column_y: 'nb', type: 'histogram' }], { limit: 10 })

    expect(option.dataset[0].source).toHaveLength(2)
  })

  it('keeps every value when the limit is null', async () => {
    const option = await capture([{ column_y: 'nb', type: 'histogram' }], { limit: null }, manyRows(30))

    expect(option.dataset[0].source).toHaveLength(30)
  })

  it('aligns every series on the first series X values when sorting by Y', async () => {
    const data = { [RESOURCE_ID]: [
      { year: 2020, nb: 3, rate: 50 }, { year: 2021, nb: 9, rate: 10 }, { year: 2022, nb: 1, rate: 40 }, { year: 2023, nb: 7, rate: 20 },
    ] }
    const option = await capture(
      [{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }],
      { sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 2 },
      data,
    )

    expect(option.dataset.map((d: { source: Array<{ year: number }> }) => d.source.map(r => r.year))).toEqual([[2021, 2023], [2021, 2023]])
  })

  // As the Y sort of the form names it: the first series requested, not the first one that loaded.
  it('ranks X by the first series alone: when it failed, the next one keeps the order it was fetched in', async () => {
    const rows = [{ year: 2020, nb: 3, rate: 50 }, { year: 2021, nb: 9, rate: 10 }, { year: 2022, nb: 1, rate: 40 }, { year: 2023, nb: 7, rate: 20 }]
    const chart = chartConfig([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }], { sort_x_by: 'axis_y', sort_x_direction: 'desc' })
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: [null, rows], columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    expect(option.dataset.map((d: { source: Array<{ year: number }> }) => d.source.map(r => r.year))).toEqual([[2020, 2021, 2022, 2023]])
  })

  it('ranks X by the next series when the first one has no columns, its profile having failed', async () => {
    const rows = [{ year: 2020, nb: 3, rate: 50 }, { year: 2021, nb: 9, rate: 10 }, { year: 2022, nb: 1, rate: 40 }]
    const chart = chartConfig([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }, { column_y: 'nb', type: 'histogram' }], { sort_x_by: 'axis_y', sort_x_direction: 'desc' })
    chart.content.series[0]!.resource_id = 'failed-profile'
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: [rows, rows, rows], columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    expect(option.dataset.map((d: { source: Array<{ year: number }> }) => d.source.map(r => r.year))).toEqual([[2020, 2022, 2021], [2020, 2022, 2021]])
  })

  it('keeps the earliest dates when limiting a date axis with the default sort', async () => {
    const data = { [RESOURCE_ID]: [
      { year: '2022-01-01', nb: 1 }, { year: '2020-01-01', nb: 2 }, { year: '2021-01-01', nb: 3 }, { year: '2019-01-01', nb: 4 },
    ] }
    const columns: ColumnsDefinition = { [RESOURCE_ID]: [{ name: 'year', type: 'date' }, { name: 'nb', type: 'number' }] }
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous', limit: 2 }, data, columns)

    expect(option.dataset[0].source.map((r: { year: Date }) => r.year.getUTCFullYear())).toEqual([2019, 2020])
  })

  it('cuts every series on the same X values', async () => {
    const option = await capture(
      [{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }],
      { sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: 2 },
      manyRows(5),
    )

    expect(option.dataset.map((d: { source: Array<{ year: number }> }) => d.source.map(r => r.year))).toEqual([[2000, 2001], [2000, 2001]])
  })
})

describe('ChartViewer rendering', () => {
  beforeEach(() => setOptionMock.mockClear())

  it('hides the legend for a single-series chart', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }])

    expect(option.legend.show).toBe(false)
    expect(option.grid.bottom).toBe(60)
  })

  it('shows the legend for a multi-series chart and leaves room for it', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }])

    expect(option.legend.show).toBe(true)
    expect(option.grid.bottom).toBe(52)
    expect(option.series.map((s: { name: string }) => s.name)).toEqual(['nb', 'rate'])
  })

  it('draws the legend with the geometry legendRows computes', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }])

    expect(option.legend).toMatchObject({ itemGap: LEGEND_GAP, itemWidth: LEGEND_ITEM_WIDTH, itemHeight: LEGEND_ITEM_HEIGHT, padding: LEGEND_PADDING })
  })

  // RGAA 7.3: what a click on the legend does, no keyboard control does.
  it('does not hide a series on a click on its legend entry', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }])

    expect(option.legend.selectedMode).toBe(false)
  })

  it('shrinks back to its height once the legend fits on one row again', async () => {
    const long = ['OPH', 'ESH', 'SEM'].map(kind => `Part des logements sociaux gérés par les ${kind} dans le département`)
    const columns = { [RESOURCE_ID]: [...COLUMNS[RESOURCE_ID]!, ...long.map(name => ({ name, type: 'number' as const }))] }
    const { wrapper } = await mountViewer(long.map(column_y => ({ column_y, type: 'line' as const })), {}, DATA, columns)
    resizeContainer(390)
    await flushPromises()
    const container = wrapper.get('[role="img"]').element as HTMLElement
    // 3 legend rows at 390 px: 384 + 2 × 22.
    expect(container.style.height).toBe('428px')
    const { resize } = initMock.mock.results.at(-1)!.value as ReturnType<typeof fakeInstance>
    resize.mockClear()

    const short: Array<SerieSpec> = [{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }]
    await wrapper.setProps({ chart: chartConfig(short), series: { data: perSeries(2, DATA), columns } })
    await flushPromises()

    expect(container.style.height).toBe('384px')
    expect(resize).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('lays the legend out again on a width change, without redrawing the chart', async () => {
    const { wrapper } = await mountViewer([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }])
    setOptionMock.mockClear()
    resizeContainer(390)
    await flushPromises()
    wrapper.unmount()

    expect(setOptionMock).toHaveBeenCalled()
    for (const [, options] of setOptionMock.mock.calls) expect(options?.notMerge).toBeFalsy()
  })

  it('numbers colliding legend labels with their series number in the chart', async () => {
    const long = ['OPH', 'ESH', 'SEM'].map(kind => `Part des logements sociaux gérés par les ${kind} dans le département`)
    const columns = { [RESOURCE_ID]: [...COLUMNS[RESOURCE_ID]!, ...long.map(name => ({ name, type: 'number' as const }))] }
    const chart = chartConfig(long.map(column_y => ({ column_y, type: 'line' as const })))
    // The first series failed to load.
    const data = [null, DATA[RESOURCE_ID]!, DATA[RESOURCE_ID]!]
    const wrapper = mount(ChartViewer, { props: { chart, series: { data, columns } } })
    await flushPromises()
    resizeContainer(390)
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    const labels = option.series.map((s: { name: string }) => option.legend.formatter(s.name) as string)
    expect(labels).toHaveLength(2)
    expect(labels[0]).toMatch(/…[^…]* \(2\)$/)
    expect(labels[1]).toMatch(/…[^…]* \(3\)$/)
  })

  it('numbers a label shared by several series and a cut label alike with the same series numbers', async () => {
    const long = ['OPH', 'ESH'].map(kind => `Part des logements sociaux gérés par les ${kind} dans le département`)
    const columns = { [RESOURCE_ID]: [...COLUMNS[RESOURCE_ID]!, ...long.map(name => ({ name, type: 'number' as const }))] }
    const { wrapper } = await mountViewer([long[0]!, 'nb', long[1]!, 'nb'].map(column_y => ({ column_y, type: 'line' as const })), {}, DATA, columns)
    resizeContainer(390)
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    const names = option.series.map((s: { name: string }) => s.name)
    expect(names).toEqual([long[0], 'nb (2)', long[1], 'nb (4)'])
    const labels = names.map((name: string) => option.legend.formatter(name) as string)
    expect(labels[0]).toMatch(/…[^…]* \(1\)$/)
    expect(labels[1]).toBe('nb (2)')
    expect(labels[2]).toMatch(/…[^…]* \(3\)$/)
    expect(labels[3]).toBe('nb (4)')
  })

  it('keeps every series name unique when a numbered name is also a column name', async () => {
    const columns = { [RESOURCE_ID]: [...COLUMNS[RESOURCE_ID]!, { name: 'nb (3)', type: 'number' as const }] }
    const names = async (columnsY: Array<string>) => (await capture(columnsY.map(column_y => ({ column_y, type: 'line' as const })), {}, DATA, columns))
      .series.map((s: { name: string }) => s.name)

    expect(await names(['nb', 'rate', 'nb', 'nb (3)'])).toEqual(['nb (1)', 'rate', 'nb (3)', 'nb (3) (4)'])
    expect(await names(['nb', 'nb (3)', 'nb'])).toEqual(['nb (1)', 'nb (3) (2)', 'nb (3)'])
  })

  it('names aggregated series with the calculation and the column', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'line' }, { column_y: 'nb', type: 'line' }, { column_y: 'year', type: 'line' }])
    chart.content.series[0]!.aggregate_y = 'sum'
    chart.content.series[1]!.aggregate_y = 'avg'
    chart.content.series[2]!.aggregate_y = 'count'
    const data = [[{ year: 2020, nb__sum: 3 }], [{ year: 2020, nb__avg: 1.5 }], [{ year: 2020, year__count: 2 }]]
    const wrapper = mount(ChartViewer, { props: { chart, series: { data, columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    expect(option.series.map((s: { name: string }) => s.name)).toEqual(['Somme de nb', 'Moyenne de nb', 'Nombre de lignes'])
  })

  it('keeps two series with the same label apart in the legend', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'nb', type: 'histogram' }])

    expect(option.series.map((s: { name: string }) => s.name)).toEqual(['nb (1)', 'nb (2)'])
  })

  it('shows the series label and the value of its Y column in the tooltip', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'line' }, { column_y: 'nb', type: 'line' }])
    chart.content.series[0]!.aggregate_y = 'sum'
    chart.content.series[1]!.aggregate_y = 'max'
    const data = [[{ year: 2020, nb__sum: 3 }], [{ year: 2020, nb__max: 2 }]]
    const wrapper = mount(ChartViewer, { props: { chart, series: { data, columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    const html = option.tooltip.formatter([
      { value: { year: 2020, nb__sum: 3 }, axisValueLabel: '2020', seriesName: 'Somme de nb', seriesIndex: 0 },
      { value: { year: 2020, nb__max: 2 }, axisValueLabel: '2020', seriesName: 'Maximum de nb', seriesIndex: 1 },
    ]) as string

    expect(html).toBe('<strong>2020</strong><br>Somme de nb: <strong>3</strong><br>Maximum de nb: <strong>2</strong><br>')
  })

  it('shows the unit of the Y axis in the tooltip of an axis, escaped', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'histogram' }])
    chart.content.y_axis = { label: null, min: null, max: null, unit: '<€>', unit_position: 'suffix' }
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: perSeries(1, DATA), columns: COLUMNS } } })
    await flushPromises()

    const html = drawnOption().tooltip.formatter([{ value: { year: 2020, nb: 3 }, axisValueLabel: '2020', seriesName: 'nb', seriesIndex: 0 }])
    expect(html).toContain('nb: <strong>3\u00A0&lt;€&gt;</strong>')
    wrapper.unmount()
  })

  // RGAA 3.3: a series color reaches 3:1 against the white background
  it('only uses series colors that reach a 3:1 contrast on white', async () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    for (const color of CHART_COLORS) {
      expect(1.05 / (luminance(color) + 0.05), color).toBeGreaterThanOrEqual(3)
    }
  })

  // RGAA 3.1: the color is not the only cue that tells the series apart
  it('gives each line series its own marker symbol and each bar series its own pattern', async () => {
    const lines = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }, { column_y: 'nb', type: 'line' }])
    expect(new Set(lines.series.map((serie: { symbol: string }) => serie.symbol)).size).toBe(3)
    expect(new Set(lines.series.map((serie: { lineStyle: { type: string } }) => serie.lineStyle.type)).size).toBe(3)

    const bars = await capture(Array.from({ length: MAX_CHART_SERIES }, () => ({ column_y: 'nb', type: 'histogram' as const })))
    const decals = bars.series.map((serie: { itemStyle?: { decal?: unknown } }) => JSON.stringify(serie.itemStyle?.decal ?? null))
    expect(new Set(decals).size).toBe(MAX_CHART_SERIES)
  })

  it('draws an area series as a filled line with the markers and dashes of a line', async () => {
    const option = await capture([{ column_y: 'nb', type: 'area' }])

    expect(option.series[0]).toMatchObject({ type: 'line', areaStyle: { opacity: 0.3 }, lineStyle: { color: CHART_COLORS[0] } })
    expect(option.series[0].symbol).toBeDefined()
  })

  it('describes an area chart as in areas', async () => {
    const { wrapper } = await mountViewer([{ column_y: 'nb', type: 'area' }])
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toMatch(/^Graphique en aires : year en abscisse/)
    wrapper.unmount()
  })

  // RGAA 1.1: the canvas gets a text alternative summing up the chart
  // Its lists are joined in French whatever the browser language: happy-dom's navigator is en-US.
  it('describes the chart type, its axes and its number of values to assistive technologies', async () => {
    const { wrapper } = await mountViewer([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'line' }])
    const container = wrapper.find('[role="img"]')
    expect(container.attributes('aria-label')).toBe('Graphique en barres et en courbes : year en abscisse, nb et rate en ordonnée, 2 valeurs.')
    wrapper.unmount()

    const single = await mountViewer([{ column_y: 'nb', type: 'line' }], {}, { [RESOURCE_ID]: [{ year: 2020, nb: 3, rate: 1 }] })
    expect(single.wrapper.find('[role="img"]').attributes('aria-label')).toBe('Graphique en courbes : year en abscisse, nb en ordonnée, 1 valeur.')
    single.wrapper.unmount()
  })

  it('describes only the series drawn when the first one failed', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'line' }])
    // The wrapper gives a failed series a null slot: here the first one.
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: [null, DATA[RESOURCE_ID]!], columns: COLUMNS } } })
    await flushPromises()
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe('Graphique en courbes : year en abscisse, rate en ordonnée, 2 valeurs.')
    wrapper.unmount()
  })

  it('leaves out a series whose slot is null', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }, { column_y: 'nb', type: 'histogram' }])
    const rows = DATA[RESOURCE_ID]!
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: [rows, null, rows], columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()

    expect(option.series.map((s: { name: string }) => s.name)).toEqual(['nb (1)', 'nb (3)'])
    // The third series keeps the colour of its slot, not the one the failed series left free.
    expect(option.series.map((s: { itemStyle: { color: string } }) => s.itemStyle.color)).toEqual([CHART_COLORS[0], CHART_COLORS[2]])
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe('Graphique en courbes et en barres : year en abscisse, nb (1) et nb (3) en ordonnée, 2 valeurs.')
    wrapper.unmount()
  })

  it('counts the values kept by the limit', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'line' }])
    chart.content.x_axis.limit = 1
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: [DATA[RESOURCE_ID]!], columns: COLUMNS } } })
    await flushPromises()
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toContain('nb en ordonnée, 1 valeur.')
    wrapper.unmount()
  })

  it('shows a dash in the tooltip for a missing value', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }])

    const html = option.tooltip.formatter([
      { value: { year: 2021, nb: 5 }, axisValueLabel: '2021', seriesName: 'nb', seriesIndex: 0 },
      { value: { year: 2021, rate: null }, axisValueLabel: '2021', seriesName: 'rate', seriesIndex: 1 },
      { value: { year: 2021 }, axisValueLabel: '2021', seriesName: 'rate', seriesIndex: 1 },
    ]) as string

    expect(html).toBe(`<strong>2021</strong><br>nb: <strong>${(5).toLocaleString()}</strong><br>rate: <strong>–</strong><br>rate: <strong>–</strong><br>`)
  })

  it('plots each series on the same resource from its own data', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }])
    chart.content.series[0]!.aggregate_y = 'max'
    chart.content.series[1]!.aggregate_y = 'max'
    const data = [
      [{ year: 2020, nb__max: 3 }, { year: 2021, nb__max: 5 }],
      [{ year: 2020, rate__max: 1.5 }, { year: 2021, rate__max: 2.5 }],
    ]
    const wrapper = mount(ChartViewer, { props: { chart, series: { data, columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    expect(option.dataset.map((d: { source: Array<Record<string, unknown>> }) => d.source)).toEqual([data[0], data[1]])
    expect(option.series.map((s: { encode: { y: string } }) => s.encode.y)).toEqual(['nb__max', 'rate__max'])
    // Without it, ECharts draws every series from the first dataset.
    expect(option.series.map((s: { datasetIndex: number }) => s.datasetIndex)).toEqual([0, 1])
  })

  it('returns an empty tooltip when the formatter receives no series', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }])

    expect(option.tooltip.formatter([])).toBe('')
  })

  it('keeps the date formatter and hides overlaps on a time x axis', async () => {
    const data = { [RESOURCE_ID]: [{ year: '2020-01-01', nb: 3 }, { year: '2021-01-01', nb: 5 }] }
    const columns: ColumnsDefinition = { [RESOURCE_ID]: [{ name: 'year', type: 'date' }, { name: 'nb', type: 'number' }] }
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' }, data, columns)

    expect(option.xAxis.type).toBe('time')
    expect(option.xAxis.axisLabel.hideOverlap).toBe(true)
    expect(typeof option.xAxis.axisLabel.formatter).toBe('function')
  })

  it('keeps the raw dates of a discrete date axis, shared by every series, and formats their labels', async () => {
    const data = { [RESOURCE_ID]: [{ year: '2021-01-01', nb: 5, rate: 1 }, { year: '2020-01-01', nb: 3, rate: 2 }] }
    const columns: ColumnsDefinition = { [RESOURCE_ID]: [{ name: 'year', type: 'date' }, { name: 'nb', type: 'number' }, { name: 'rate', type: 'number' }] }
    const option = await capture([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }], { type: 'discrete' }, data, columns)

    // Date objects would be distinct categories for each series.
    expect(option.dataset.map((d: { source: Array<{ year: unknown }> }) => d.source.map(r => r.year))).toEqual([['2020-01-01', '2021-01-01'], ['2020-01-01', '2021-01-01']])
    const label = option.xAxis.axisLabel.formatter('2020-01-01')
    expect(label).toMatch(/20/)
    expect(label).not.toContain('GMT')
  })

  it('draws a chart stored without a Y axis, with no name, bounds or unit', async () => {
    const chart = chartConfig([{ column_y: 'nb', type: 'histogram' }])
    delete chart.content.y_axis
    mount(ChartViewer, { props: { chart, series: { data: [DATA[RESOURCE_ID]!], columns: COLUMNS } } })
    await flushPromises()
    const option = drawnOption()
    expect(option.yAxis).toMatchObject({ name: undefined, min: undefined, max: undefined })
    expect(option.yAxis.axisLabel.formatter(3)).toBe('3')
  })

  it('keeps integer y ticks for integer data', async () => {
    const option = await capture([{ column_y: 'nb', type: 'histogram' }])

    expect(option.yAxis.minInterval).toBe(1)
  })

  it('allows fractional y ticks when a value is fractional', async () => {
    const option = await capture([{ column_y: 'nb', type: 'histogram' }, { column_y: 'rate', type: 'histogram' }])

    expect(option.yAxis.minInterval).toBeUndefined()
  })

  it('smooths lines and keeps at most 12 markers, offset per series', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }, { column_y: 'rate', type: 'line' }], {}, manyRows(48))
    const [a, b] = option.series

    expect(a.smooth).toBe(true)
    expect(a.showAllSymbol).toBe(true)
    const shown = (s: { symbolSize: (v: unknown, p: { dataIndex: number }) => number }) =>
      Array.from({ length: 48 }, (_, i) => s.symbolSize(null, { dataIndex: i })).map((v, i) => v > 0 ? i : -1).filter(i => i >= 0)
    expect(shown(a)).toHaveLength(12)
    expect(shown(b)).toHaveLength(12)
    expect(shown(a)).not.toEqual(shown(b))
  })
})

describe('ChartViewer continuous X bounds', () => {
  beforeEach(() => setOptionMock.mockClear())

  const PROFILED: ColumnsDefinition = {
    [RESOURCE_ID]: [
      { name: 'year', type: 'number', min: 1900, max: 2100 },
      { name: 'nb', type: 'number' },
      { name: 'rate', type: 'number' },
    ],
  }

  it('keeps the profile bounds when every value is shown', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' }, manyRows(10), PROFILED)

    expect([option.xAxis.min, option.xAxis.max]).toEqual([1900, 2100])
  })

  it('bounds the axis to the values kept by the limit', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous', sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: 3 }, manyRows(10), PROFILED)

    expect([option.xAxis.min, option.xAxis.max]).toEqual([2000, 2002])
  })

  it('bounds the axis to the drawn values when a filter is set', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' }, manyRows(10), PROFILED, true)

    expect([option.xAxis.min, option.xAxis.max]).toEqual([2000, 2009])
  })

  it('bounds the axis to the fetched values when the groups are truncated', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' }, manyRows(50), PROFILED, false, true)

    expect([option.xAxis.min, option.xAxis.max]).toEqual([2000, 2049])
  })
})

describe('ChartViewer numeric X labels', () => {
  beforeEach(() => setOptionMock.mockClear())

  it('shows years on a continuous axis without a thousands separator', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' })

    expect([2018, 2019, 2020].map(v => option.xAxis.axisLabel.formatter(v))).toEqual(['2018', '2019', '2020'])
  })

  it('still reads years as years when some X values are empty', async () => {
    const data = { [RESOURCE_ID]: [{ year: null, nb: 1, rate: 1 }, { year: 2018, nb: 2, rate: 2 }, { year: undefined, nb: 2, rate: 2 }] }
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' }, data)

    expect(option.xAxis.axisLabel.formatter(2018)).toBe('2018')
    expect(option.xAxis.minInterval).toBe(1)
  })

  it('formats the year of the tooltip title and of the axis pointer like the axis labels', async () => {
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' })

    const html = option.tooltip.formatter([{ value: { year: 2018, nb: 3 }, axisValue: 2018, axisValueLabel: '2,018', seriesName: 'nb', seriesIndex: 0 }]) as string
    expect(html.startsWith('<strong>2018</strong>')).toBe(true)
    expect(option.xAxis.axisPointer.label.formatter({ value: 2018 })).toBe('2018')
  })

  // The test locale is not French: only check grouping and decimals are kept.
  it('keeps thousands separators and decimals for other numbers on a continuous axis', async () => {
    const data = { [RESOURCE_ID]: [{ year: 1500, nb: 1, rate: 1 }, { year: 250000, nb: 2, rate: 2 }] }
    const option = await capture([{ column_y: 'nb', type: 'line' }], { type: 'continuous' }, data)

    expect(option.xAxis.axisLabel.formatter(250000)).toMatch(/^250\D000$/)
    expect(option.xAxis.axisLabel.formatter(2.5)).toMatch(/^2\D5$/)
  })
})

describe('ChartViewer capture', () => {
  beforeEach(() => {
    setOptionMock.mockClear()
    initMock.mockClear()
  })

  // The saved image fills the 224×160 media box of VisualizationCard (the API keeps it within
  // 250px): its size must not follow the preview, wide on desktop and tall on mobile.
  it('renders the image off screen at a fixed size with the card ratio', async () => {
    const { wrapper } = await mountViewer([{ column_y: 'nb', type: 'histogram' }])
    const [previewContainer] = initMock.mock.calls[0]!
    const previewOption = drawnOption()

    const url = (wrapper.vm as unknown as { capture: () => string | null }).capture()

    expect(url).toBe('data:image/png;base64,AAAA')
    expect(initMock).toHaveBeenCalledTimes(2)
    const [container, , options] = initMock.mock.calls[1]!
    expect(container).not.toBe(previewContainer)
    expect(container.isConnected).toBe(false)
    expect(options).toMatchObject({ width: CHART_IMAGE_WIDTH, height: CHART_IMAGE_HEIGHT })
    expect(CHART_IMAGE_WIDTH / CHART_IMAGE_HEIGHT).toBeCloseTo(224 / 160)
    // No animation: the image is taken right after the option is set.
    expect(setOptionMock.mock.calls.at(-1)![0]).toEqual({ ...previewOption, animation: false })
    const offscreen = initMock.mock.results[1]!.value as ReturnType<typeof fakeInstance>
    expect(offscreen.getDataURL).toHaveBeenCalledWith(expect.objectContaining({ pixelRatio: 1, backgroundColor: '#fff' }))
    expect(offscreen.dispose).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('draws no legend in the image, whatever the number of series', async () => {
    const single = await capture([{ column_y: 'nb', type: 'line' }])
    const series = Array.from({ length: MAX_CHART_SERIES }, () => ({ column_y: 'nb', type: 'line' as const }))
    const { wrapper } = await mountViewer(series)
    resizeContainer(390)
    await flushPromises()
    ;(wrapper.vm as unknown as { capture: () => string | null }).capture()
    const image = setOptionMock.mock.calls.at(-1)![0]
    wrapper.unmount()

    expect(image.legend.show).toBe(false)
    expect(image.grid).toEqual(single.grid)
  })
})

describe('ChartViewer pie and donut', () => {
  beforeEach(() => {
    setOptionMock.mockClear()
    initMock.mockClear()
  })

  const { locale } = useTranslation()
  const pie: Array<SerieSpec> = [{ column_y: 'nb', type: 'pie' }]
  const signedRows = { [RESOURCE_ID]: [2020, 2021, 2022, 2023, 2024].map((year, i) => ({ year, nb: [1, 3, null, 0, -2][i] })) }
  // The test locale is not French: the spaces of a share are left out.
  const spaceless = (text: string) => text.replace(/\s/g, '')
  const sliceNames = (option: { series: Array<{ data: Array<{ name: string }> }> }) => option.series[0]!.data.map(slice => slice.name)

  it('draws a pie without axes, one legend entry per category', async () => {
    const option = await capture(pie)

    expect(option.series[0]).toMatchObject({ type: 'pie', radius: [0, '65%'] })
    for (const key of ['xAxis', 'yAxis', 'grid', 'dataset']) expect(option).not.toHaveProperty(key)
    expect(option.legend.show).toBe(true)
    expect(option.tooltip.trigger).toBe('item')
    expect(sliceNames(option)).toEqual(['2020', '2021'])
  })

  it('draws a donut with an inner radius', async () => {
    const option = await capture([{ column_y: 'nb', type: 'donut' }])

    expect(option.series[0]).toMatchObject({ type: 'pie', radius: ['40%', '65%'] })
  })

  it('keeps the sort and the limit on the slices', async () => {
    const data = { [RESOURCE_ID]: [{ year: 2020, nb: 3 }, { year: 2021, nb: 9 }, { year: 2022, nb: 1 }, { year: 2023, nb: 7 }] }
    const option = await capture(pie, { sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 2 }, data)

    expect(sliceNames(option)).toEqual(['2021', '2023'])
  })

  it('labels each slice with its share', async () => {
    const option = await capture(pie)

    expect(spaceless(option.series[0].label.formatter({ value: 2 }))).toBe('25%')
  })

  it('rounds each share once, from its value', async () => {
    const data = { [RESOURCE_ID]: [{ year: 2020, nb: 1246 }, { year: 2021, nb: 8754 }] }
    const option = await capture(pie, {}, data)

    expect([1246, 8754].map(value => spaceless(option.series[0].label.formatter({ value })))).toEqual(['12%', '88%'])
  })

  it('labels a share under 1 % or above 99,9 % with the bound it passes', async () => {
    const data = { [RESOURCE_ID]: [{ year: 2020, nb: 1 }, { year: 2021, nb: 9999 }] }
    const option = await capture(pie, {}, data)

    expect(spaceless(option.series[0].label.formatter({ value: 1 }))).toBe('<1%')
    expect(spaceless(option.tooltip.formatter({ name: '2020', value: 1, seriesName: 'nb' }))).toContain('(<1%)')
    expect(spaceless(option.series[0].label.formatter({ value: 9999 }))).toMatch(/^>99\D9%$/)
  })

  it('leaves out the rows without a positive value', async () => {
    const option = await capture(pie, {}, signedRows)

    expect(option.series[0].data.map((slice: { value: number }) => slice.value)).toEqual([1, 3])
  })

  it('draws neither a grey disc nor a legend without any slice', async () => {
    const option = await capture(pie, {}, { [RESOURCE_ID]: [] })

    expect(option.series[0].data).toEqual([])
    expect(option.series[0].showEmptyCircle).toBe(false)
    expect(option.legend.show).toBe(false)
  })

  it('keeps two slices of the same category apart', async () => {
    const data = { [RESOURCE_ID]: [{ year: 2020, nb: 3 }, { year: 2020, nb: 5 }] }
    const { wrapper } = await mountViewer(pie, {}, data)
    resizeContainer(600)
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    expect(sliceNames(option)).toEqual(['2020 (1)', '2020 (2)'])
    expect(sliceNames(option).map(name => option.legend.formatter(name))).toEqual(['2020 (1)', '2020 (2)'])
  })

  it('gives each slice its colour and pattern', async () => {
    const option = await capture(pie, {}, { [RESOURCE_ID]: Array.from({ length: 10 }, (_, i) => ({ year: 2000 + i, nb: i + 1 })) })

    option.series[0].data.forEach((slice: { itemStyle: unknown }, i: number) => {
      expect(slice.itemStyle).toEqual({ color: CHART_COLORS[i % CHART_COLORS.length], decal: pieSliceDecal(i) })
    })
  })

  it('shows the category, the value and the share in a tooltip kept inside the chart', async () => {
    const option = await capture(pie)

    expect(option.tooltip.confine).toBe(true)
    const tooltip = option.tooltip.formatter({ name: '<2020>', value: 1234, seriesName: 'nb' })
    expect(tooltip).toContain(`<strong>&lt;2020&gt;</strong><br>nb: <strong>${new Intl.NumberFormat(locale).format(1234)}</strong>`)
    expect(spaceless(option.tooltip.formatter({ name: '2020', value: 2, seriesName: 'nb' }))).toContain('(25%)')
  })

  it('formats the date categories like the X labels', async () => {
    const { formatDate } = useFormatDate()
    const data = { [RESOURCE_ID]: [{ year: '2020-01-01', nb: 3 }, { year: '2021-06-15', nb: 5 }] }
    const columns: ColumnsDefinition = { [RESOURCE_ID]: [{ name: 'year', type: 'date' }, { name: 'nb', type: 'number' }] }
    const option = await capture(pie, {}, data, columns)

    expect(sliceNames(option)).toEqual(['2020-01-01', '2021-06-15'].map(date => formatDate(new Date(date), { dateStyle: 'short' })))
    expect(option.tooltip.formatter({ name: sliceNames(option)[1], dataIndex: 1, value: 5, seriesName: 'nb' }))
      .toContain(`<strong>${formatDate(new Date('2021-06-15'), { dateStyle: 'medium' })}</strong>`)
  })

  it('leaves room under the pie for every row of the legend, without scrolling', async () => {
    const data = { [RESOURCE_ID]: Array.from({ length: 30 }, (_, i) => ({ year: 2000 + i, nb: i + 1 })) }
    const { wrapper } = await mountViewer(pie, {}, data)
    resizeContainer(600)
    await flushPromises()
    const option = drawnOption()
    const rows = legendRows(sliceNames(option).map(name => name.length * 7), 600)

    expect(rows).toBeGreaterThan(1)
    expect(option.series[0].bottom).toBe(20 + legendHeight(rows))
    expect(option).not.toHaveProperty('grid')
    expect(option.legend.type).toBeUndefined()
    expect((wrapper.get('[role="img"]').element as HTMLElement).style.height).toBe(`${384 + (rows - 1) * LEGEND_ROW_STEP}px`)
    wrapper.unmount()
  })

  it('cuts the category labels in the middle, keeping them distinct', async () => {
    const long = ['OPH', 'ESH'].map(kind => `Nombre de logements sociaux gérés par les ${kind}`)
    const data = { [RESOURCE_ID]: long.map((year, i) => ({ year, nb: i + 1 })) }
    const { wrapper } = await mountViewer(pie, {}, data)
    resizeContainer(390)
    await flushPromises()
    const option = drawnOption()
    wrapper.unmount()

    const labels = sliceNames(option).map(name => option.legend.formatter(name) as string)
    expect(labels[0]).toMatch(/^Nombre.*….*les OPH$/)
    expect(labels[1]).toMatch(/^Nombre.*….*les ESH$/)
  })

  it('labels the slices of the image with their category and share, without a legend', async () => {
    const { wrapper } = await mountViewer(pie)
    ;(wrapper.vm as unknown as { capture: () => string | null }).capture()
    const image = setOptionMock.mock.calls.at(-1)![0]
    wrapper.unmount()

    expect(image.legend.show).toBe(false)
    // ECharts truncates each line on its own: the share keeps a line of its own.
    expect(image.series[0].label).toMatchObject({ overflow: 'truncate', alignTo: 'none' })
    expect(spaceless(image.series[0].label.formatter({ name: '2020', value: 2 }))).toBe('2020:25%')
  })

  it('writes in the image that the shares are of the values drawn when the rows are cut, and nothing otherwise', async () => {
    const rows = { [RESOURCE_ID]: [2020, 2021, 2022].map(year => ({ year, nb: 1 })) }
    const imageOf = async (...args: Parameters<typeof mountViewer>) => {
      const { wrapper } = await mountViewer(...args)
      ;(wrapper.vm as unknown as { capture: () => string | null }).capture()
      wrapper.unmount()
      return setOptionMock.mock.calls.at(-1)![0]
    }

    const cut = await imageOf(pie, { limit: 2 }, rows)
    expect(cut.title.text).toBe('Les parts portent sur les 2 valeurs représentées.')
    expect(cut.series[0].bottom).toBe(40)

    const veiled = await imageOf(pie, { sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 2 }, rows, COLUMNS, false, true)
    expect(veiled.title.text).toBe('Les parts portent sur les 2 valeurs représentées.')

    const whole = await imageOf(pie, {}, rows)
    expect(whole).not.toHaveProperty('title')
    expect(whole.series[0].bottom).toBe(20)
  })

  it('says how many values the pie leaves out, and nothing when it leaves none out', async () => {
    const { wrapper } = await mountViewer(pie, {}, signedRows)
    expect(wrapper.text()).toContain('3 valeurs négatives, nulles ou absentes ne sont pas représentées.')
    wrapper.unmount()

    const whole = await mountViewer(pie)
    expect(whole.wrapper.text()).toBe('')
    whole.wrapper.unmount()
  })

  it('shows the unit of the Y axis in the tooltip of a slice', async () => {
    const chart = chartConfig(pie)
    chart.content.y_axis = { label: null, min: null, max: null, unit: '€', unit_position: 'suffix' }
    const wrapper = mount(ChartViewer, { props: { chart, series: { data: perSeries(1, DATA), columns: COLUMNS } } })
    await flushPromises()

    expect(drawnOption().tooltip.formatter({ name: '2020', value: 3, seriesName: 'nb' })).toContain('<strong>3\u00A0€</strong>')
    wrapper.unmount()
  })

  it('says the shares are of the values drawn when the limit cuts the rows, not when a filter does', async () => {
    const rows = { [RESOURCE_ID]: [2020, 2021, 2022].map(year => ({ year, nb: 1 })) }
    const { wrapper } = await mountViewer(pie, { limit: 2 }, rows)
    expect(wrapper.text()).toContain('Les parts portent sur les 2 valeurs représentées.')
    wrapper.unmount()

    const filtered = await mountViewer(pie, {}, rows, COLUMNS, true)
    expect(filtered.wrapper.text()).toBe('')
    filtered.wrapper.unmount()
  })

  it('says nothing of the shares of a full page when no value is left beyond it', async () => {
    const rows = { [RESOURCE_ID]: Array.from({ length: 50 }, (_, i) => ({ year: 2000 + i, nb: 1 })) }
    const { wrapper } = await mountViewer(pie, {}, rows)
    expect(wrapper.text()).toBe('')
    wrapper.unmount()

    const more = await mountViewer(pie, { sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: 50 }, rows, COLUMNS, false, true)
    expect(more.wrapper.text()).toContain('Les parts portent sur les 50 valeurs représentées.')
    more.wrapper.unmount()
  })

  it('leaves the note on the shares to the truncation warning that veils the chart', async () => {
    const rows = { [RESOURCE_ID]: [2020, 2021, 2022].map(year => ({ year, nb: 1 })) }
    const { wrapper } = await mountViewer(pie, { sort_x_by: 'axis_y', sort_x_direction: 'desc', limit: 2 }, rows, COLUMNS, false, true)
    expect(wrapper.text()).toBe('')
    wrapper.unmount()
  })

  it('describes a donut by its parts', async () => {
    const { wrapper } = await mountViewer([{ column_y: 'nb', type: 'donut' }])
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Graphique en donut : nb par year, 2 parts.')
    wrapper.unmount()
  })
})
