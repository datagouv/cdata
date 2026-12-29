import { chartDraftToForm, copyFilter, defaultXColumn, fitsInChart, hasMixedSeries, indicatorDraftToForm, isChart, isCircularType, toChartApi, toIndicatorApi, toOwnedForm } from '@datagouv/components-next'
import type { Chart, ChartDraftForm, ChartForm, ColumnDefinition, ColumnType, DataSeriesForm, DataSeriesType, Indicator, IndicatorDraftForm, Owned, OwnedWithId, TranslationFunction, VisualizationClass, VisualizationForApi, XAxisType } from '@datagouv/components-next'
import { toAssistantVisualization } from '~/utils/assistant'
import { applySerieCalculation, chartTypeEnabled, columnsTakenByOthers, fillSeriesColumnY, newSeriesForm, serieRequiresColumnY } from '~/utils/charts'
import type { ColumnsOf } from '~/utils/charts'
import type { AssistantVisualization, ChartChanges, VisualizationToolResult } from '~/utils/assistant'
import { keepIndicatorColumn } from '~/utils/indicators'

const DEFAULT_LIMIT_WITHOUT_FITTING_COLUMN = 10

// Producer, privacy and extras belong to the visualization, whatever its type: the drafts carry them once.
export type VisualizationDrafts = Pick<ChartForm, 'owned' | 'private' | 'extras'> & {
  class: VisualizationClass
  resourceId: string
  chart: ChartDraftForm
  indicator: IndicatorDraftForm
  // The columns of the chosen resource may arrive after a round trip through Indicator: only these series lose those it lacks.
  movedSeries: Array<DataSeriesForm>
  // Like movedSeries for the indicator: a stored indicator keeps a column its profile lacks, its preview says so.
  indicatorColumnCheckedOn: string | null
  // A column taken from the chart is checked on the next columns, yet a type switch is no resource change to wait for.
  indicatorColumnUnchecked: boolean
  // What the first series became on the way to Indicator: unless the user changes it, the way back leaves that series alone.
  indicatorFromChart: IndicatorCalculation | null
  // The X axis a pie made discrete: leaving the pie gives its type back, unless its column changed meanwhile.
  xAxisBeforeCircular: Pick<ChartDraftForm['x_axis'], 'column_x' | 'type'> | null
}

type IndicatorCalculation = Pick<IndicatorDraftForm, 'aggregate' | 'column'>

function defaultTitle(visualizationClass: VisualizationClass, t: TranslationFunction): string {
  return visualizationClass === 'Chart' ? t('Mon graphique') : t('Mon indicateur')
}

export function newDrafts(owned: OwnedWithId, t: TranslationFunction): VisualizationDrafts {
  return {
    class: 'Chart',
    resourceId: '',
    owned: { ...owned },
    private: false,
    extras: {},
    chart: {
      title: defaultTitle('Chart', t),
      description: '',
      x_axis: {
        column_x: '',
        type: 'discrete',
        limit: null,
        sort_combined: '',
      },
      y_axis: {
        label: '',
        min: null,
        max: null,
        unit: '',
        unit_position: 'suffix',
      },
      filter: null,
      chart_type: 'histogram',
      series: [],
    },
    indicator: {
      title: defaultTitle('Indicator', t),
      description: '',
      resource_id: '',
      column: null,
      aggregate: 'count',
      filters: null,
      unit: '',
      unit_position: 'suffix',
    },
    movedSeries: [],
    indicatorColumnCheckedOn: null,
    indicatorColumnUnchecked: false,
    indicatorFromChart: null,
    xAxisBeforeCircular: null,
  }
}

export function draftsFrom(visualization: Chart | Indicator, t: TranslationFunction): VisualizationDrafts {
  const drafts = newDrafts(toOwnedForm(visualization), t)
  drafts.private = visualization.private
  drafts.extras = visualization.extras
  if (isChart(visualization)) {
    drafts.chart = chartDraftToForm(visualization)
    drafts.resourceId = visualization.content.series[0]?.resource_id ?? ''
    drafts.indicator.resource_id = drafts.resourceId
  }
  else {
    drafts.class = 'Indicator'
    drafts.indicator = indicatorDraftToForm(visualization)
    drafts.resourceId = visualization.content.resource_id
  }
  drafts.indicatorColumnCheckedOn = drafts.resourceId
  return drafts
}

export function activeForm(drafts: VisualizationDrafts): ChartDraftForm | IndicatorDraftForm {
  return drafts.class === 'Chart' ? drafts.chart : drafts.indicator
}

export function draftForApi(drafts: VisualizationDrafts): VisualizationForApi {
  const fields = { owned: drafts.owned, private: drafts.private, extras: drafts.extras }
  return drafts.class === 'Chart' ? toChartApi({ ...drafts.chart, ...fields }) : toIndicatorApi({ ...drafts.indicator, ...fields })
}

// A new chart counts the rows of each X value, until the user picks a calculation.
function ensureDefaultSeries(drafts: VisualizationDrafts) {
  if (!drafts.resourceId || drafts.chart.series.length > 0) return
  drafts.chart.series.push({
    type: drafts.chart.chart_type ?? 'histogram',
    column_y: '',
    aggregate_y: 'count',
    resource_id: drafts.resourceId,
    filters: copyFilter(drafts.chart.filter),
    column_x_name_override: null,
  })
}

export function isChartShowable(chart: ChartDraftForm): boolean {
  return !!chart.x_axis.column_x && chart.series.length > 0
}

// An empty id comes from a dataset change, which must not move the series.
export function chooseResource(drafts: VisualizationDrafts, id: string) {
  const used = drafts.chart.series[0]?.resource_id
  if (id && used && used !== id) {
    drafts.movedSeries = drafts.chart.series.filter(serie => serie.resource_id === used)
    for (const serie of drafts.movedSeries) serie.resource_id = id
  }
  drafts.resourceId = id
  drafts.indicator.resource_id = id
  ensureDefaultSeries(drafts)
}

// The series of a chart that is not mixed take the type and filter of the form, edited meanwhile, like the new one.
export function addSeries(chart: ChartDraftForm, resourceId: string, columns: Array<ColumnDefinition>) {
  if (!hasMixedSeries(chart)) {
    for (const serie of chart.series) {
      serie.type = chart.chart_type ?? serie.type
      serie.filters = copyFilter(chart.filter)
    }
  }
  chart.series.push(newSeriesForm(chart, resourceId, columns))
}

// The form read its type and filter from the first series: once those left agree, it takes theirs, which the save keeps.
export function removeSeries(chart: ChartDraftForm, index: number) {
  const wasMixed = hasMixedSeries(chart)
  chart.series.splice(index, 1)
  const kept = chart.series[0]
  if (wasMixed && kept && !hasMixedSeries(chart)) {
    chart.chart_type = kept.type
    chart.filter = copyFilter(kept.filters)
  }
}

export function setProducer(drafts: VisualizationDrafts, producer: Owned | null) {
  if (!producer) return
  drafts.owned = toOwnedForm(producer)
}

// A pie or a donut has a slice per X value: its X axis is discrete whatever the column.
function xAxisTypeFor(chart: Pick<ChartForm, 'chart_type'>, columnType: ColumnType | undefined): XAxisType {
  if (!isCircularType(chart.chart_type) && (columnType === 'number' || columnType === 'date')) {
    return 'continuous'
  }
  return 'discrete'
}

// The one writer of a chosen type: a type the series do not allow is refused.
export function setChartType(drafts: VisualizationDrafts, type: DataSeriesType, columns: Array<Pick<ColumnDefinition, 'name' | 'type'>> | null): boolean {
  const { chart } = drafts
  if (!chartTypeEnabled(type, chart.series)) return false
  const wasCircular = isCircularType(chart.chart_type)
  chart.chart_type = type
  if (isCircularType(type) && !wasCircular) enterCircular(drafts, columns)
  else if (!isCircularType(type) && wasCircular) leaveCircular(drafts, columns)
  return true
}

function enterCircular(drafts: VisualizationDrafts, columns: Array<Pick<ColumnDefinition, 'name' | 'type'>> | null) {
  const { chart } = drafts
  drafts.xAxisBeforeCircular = { column_x: chart.x_axis.column_x, type: chart.x_axis.type }
  fitXAxisType(chart, columns)
  // Summed by tabular-api per X value: raw values would draw one slice per row.
  for (const serie of chart.series) {
    if (!serie.aggregate_y) applySerieCalculation(serie, 'sum', chart.x_axis.column_x, columns, columnsTakenByOthers(chart.series, serie))
  }
}

function leaveCircular(drafts: VisualizationDrafts, columns: Array<Pick<ColumnDefinition, 'name' | 'type'>> | null) {
  const before = drafts.xAxisBeforeCircular
  drafts.xAxisBeforeCircular = null
  if (before && before.column_x === drafts.chart.x_axis.column_x) drafts.chart.x_axis.type = before.type
  else fitXAxisType(drafts.chart, columns)
}

// Columns not known yet: only a pie decides the X axis without them.
function fitXAxisType(chart: ChartDraftForm, columns: Array<Pick<ColumnDefinition, 'name' | 'type'>> | null) {
  if (!columns && !isCircularType(chart.chart_type)) return
  chart.x_axis.type = xAxisTypeFor(chart, columns?.find(column => column.name === chart.x_axis.column_x)?.type)
}

// A count series counts the X column by convention: every one of them follows it.
export function setColumnX(chart: ChartDraftForm, column: Pick<ColumnDefinition, 'name' | 'type'> | null) {
  chart.x_axis.column_x = column?.name ?? ''
  chart.x_axis.type = xAxisTypeFor(chart, column?.type)
  if (column?.type === 'date') {
    chart.x_axis.sort_combined = 'axis_x-asc'
    if (chart.chart_type === 'histogram') chart.chart_type = 'line'
  }
  for (const serie of chart.series) {
    if (serie.aggregate_y === 'count') serie.column_y = chart.x_axis.column_x
  }
}

function ensureColumnX(chart: ChartDraftForm, columns: Array<ColumnDefinition>) {
  if (chart.x_axis.column_x) return
  const column = defaultXColumn(columns)
  if (!column) return
  chart.x_axis.column_x = column.name
  chart.x_axis.type = xAxisTypeFor(chart, column.type)
  // Too many values for one chart: its first ones in X order are exact, hence no truncation warning
  if (!fitsInChart(column) && chart.x_axis.limit == null && !chart.x_axis.sort_combined) {
    chart.x_axis.sort_combined = 'axis_x-asc'
    chart.x_axis.limit = DEFAULT_LIMIT_WITHOUT_FITTING_COLUMN
  }
}

function fillEmptySeriesColumnY(chart: ChartDraftForm, resourceId: string, columns: Array<ColumnDefinition>) {
  for (const serie of chart.series) {
    if (serie.column_y !== '' || serie.resource_id !== resourceId) continue
    // Any other calculation needs the user's column: counting X or guessing a column would change what the series shows.
    if (serie.aggregate_y !== 'count') continue
    fillSeriesColumnY(serie, chart.x_axis.column_x, columns, columnsTakenByOthers(chart.series, serie))
  }
}

function dropColumnsMissingFrom(chart: ChartDraftForm, moved: Array<DataSeriesForm>, columns: Array<ColumnDefinition>) {
  const names = columns.map(column => column.name)
  if (chart.x_axis.column_x && !names.includes(chart.x_axis.column_x)) chart.x_axis.column_x = ''
  for (const serie of moved) {
    if (serie.column_y && !names.includes(serie.column_y)) serie.column_y = ''
    if (serie.column_x_name_override && !names.includes(serie.column_x_name_override)) serie.column_x_name_override = null
  }
}

// Only a resource the user switched to drops the columns it lacks: a stored chart keeps them, its preview says so.
function fitChartToColumns(drafts: VisualizationDrafts, columns: Array<ColumnDefinition>) {
  const { chart } = drafts
  if (drafts.movedSeries.length > 0) {
    dropColumnsMissingFrom(chart, drafts.movedSeries, columns)
    drafts.movedSeries = []
  }
  ensureColumnX(chart, columns)
  fillEmptySeriesColumnY(chart, drafts.resourceId, columns)
}

export function fitDraftToColumns(drafts: VisualizationDrafts, columns: Array<ColumnDefinition> | null) {
  // Unknown columns (failed profile) drop nothing: a retry may still bring them.
  if (!columns) return
  if (drafts.class === 'Chart') {
    fitChartToColumns(drafts, columns)
  }
  else if (drafts.indicatorColumnUnchecked || drafts.indicatorColumnCheckedOn !== drafts.resourceId) {
    const untouched = isIndicatorFromChart(drafts)
    drafts.indicator.column = keepIndicatorColumn(drafts.indicator.column, drafts.indicator.aggregate, columns)
    if (untouched) drafts.indicatorFromChart = indicatorCalculation(drafts.indicator)
    drafts.indicatorColumnCheckedOn = drafts.resourceId
    drafts.indicatorColumnUnchecked = false
  }
}

// Until the columns of a newly chosen resource arrive, the draft may still hold those of the previous one.
export function awaitsNewResourceColumns(drafts: VisualizationDrafts): boolean {
  return drafts.class === 'Chart' ? drafts.movedSeries.length > 0 : drafts.indicatorColumnCheckedOn !== drafts.resourceId
}

function indicatorCalculation({ aggregate, column }: IndicatorCalculation): IndicatorCalculation {
  return { aggregate, column }
}

function isIndicatorFromChart(drafts: VisualizationDrafts): boolean {
  const from = drafts.indicatorFromChart
  return !!from && from.aggregate === drafts.indicator.aggregate && from.column === drafts.indicator.column
}

function chartToIndicator(drafts: VisualizationDrafts, t: TranslationFunction) {
  const { chart, indicator } = drafts
  indicator.title = chart.title === defaultTitle('Chart', t) ? defaultTitle('Indicator', t) : chart.title
  indicator.description = chart.description
  indicator.filters = copyFilter(chart.filter)
  indicator.resource_id = drafts.resourceId
  const serie = chart.series[0]
  if (serie) {
    // Raw values have no one-figure equivalent, and a count series names the X column only by convention: both count rows.
    indicator.aggregate = serie.aggregate_y || 'count'
    indicator.column = indicator.aggregate === 'count' ? null : serie.column_y || null
  }
  indicator.unit = chart.y_axis.unit ?? ''
  indicator.unit_position = chart.y_axis.unit_position
}

function indicatorToChart(drafts: VisualizationDrafts, columns: Array<ColumnDefinition> | null, t: TranslationFunction) {
  const { chart, indicator } = drafts
  chart.title = indicator.title === defaultTitle('Indicator', t) ? defaultTitle('Chart', t) : indicator.title
  chart.description = indicator.description
  chart.filter = copyFilter(indicator.filters)
  ensureDefaultSeries(drafts)
  const serie = chart.series[0]
  if (serie && !isIndicatorFromChart(drafts)) {
    serie.aggregate_y = indicator.aggregate
    serie.column_y = indicator.aggregate === 'count' ? chart.x_axis.column_x : indicator.column ?? ''
  }
  // An indicator of averages, minimums or maximums makes no pie: its series is drawn as bars.
  if (chart.chart_type && !chartTypeEnabled(chart.chart_type, chart.series)) {
    chart.chart_type = 'histogram'
    leaveCircular(drafts, columns)
  }
  chart.y_axis.unit = indicator.unit
  chart.y_axis.unit_position = indicator.unit_position
}

export function switchClass(drafts: VisualizationDrafts, to: VisualizationClass, columns: Array<ColumnDefinition> | null, t: TranslationFunction) {
  if (drafts.class === to) return
  if (to === 'Indicator') {
    chartToIndicator(drafts, t)
    drafts.indicatorFromChart = indicatorCalculation(drafts.indicator)
    drafts.indicatorColumnUnchecked = true
  }
  else {
    indicatorToChart(drafts, columns, t)
    drafts.indicatorFromChart = null
  }
  drafts.class = to
  fitDraftToColumns(drafts, columns)
}

// An incomplete indicator is still sent: its class makes udata refuse update_chart.
export function assistantVisualization(drafts: VisualizationDrafts, saved: boolean, columnsOf: ColumnsOf): AssistantVisualization | null {
  if (drafts.class === 'Chart' && (!isChartShowable(drafts.chart) || drafts.chart.series.some(serie => serieRequiresColumnY(serie, columnsOf)))) return null
  return toAssistantVisualization(draftForApi(drafts), saved)
}

// Tells whether the type was refused.
function applyChartChanges(drafts: VisualizationDrafts, changes: ChartChanges, columns: Array<Pick<ColumnDefinition, 'name' | 'type'>> | null): boolean {
  const { chart } = drafts
  if (changes.title !== undefined) chart.title = changes.title
  if (changes.description !== undefined) chart.description = changes.description
  // The form may have gained a series since the context the assistant read: a type it no longer allows is left out.
  const typeRefused = changes.content.type !== undefined && !setChartType(drafts, changes.content.type, columns)
  if (changes.content.type !== undefined && !typeRefused) {
    // Saved on every series: a chart mixed by its types alone is no longer.
    for (const serie of chart.series) serie.type = changes.content.type
  }
  const y = changes.content.y_axis
  if (y) {
    if ('label' in y) chart.y_axis.label = y.label ?? ''
    if ('unit' in y) chart.y_axis.unit = y.unit ?? ''
    if ('unit_position' in y && y.unit_position) chart.y_axis.unit_position = y.unit_position
    if ('min' in y) chart.y_axis.min = y.min ?? null
    if ('max' in y) chart.y_axis.max = y.max ?? null
  }
  return typeRefused
}

export type AssistantResultOutcome = 'applied' | 'type-refused' | 'not-a-chart' | 'other-class' | 'other-resource'

// Until the first save, a result of the other class switches the type; the draft left keeps its settings.
export function applyAssistantResult(drafts: VisualizationDrafts, result: VisualizationToolResult, saved: boolean, columns: Array<Pick<ColumnDefinition, 'name' | 'type'>> | null): AssistantResultOutcome {
  if (result.kind === 'update') {
    if (drafts.class !== 'Chart') return 'not-a-chart'
    return applyChartChanges(drafts, result.patch, columns) ? 'type-refused' : 'applied'
  }
  const { visualization } = result
  const resourceId = isChart(visualization) ? visualization.content.series[0]?.resource_id : visualization.content.resource_id
  // The resource changed while the assistant was answering: the result reads another one.
  if (resourceId !== drafts.resourceId) return 'other-resource'
  if (saved && visualization.content.class !== drafts.class) return 'other-class'
  if (isChart(visualization)) {
    Object.assign(drafts.chart, chartDraftToForm(visualization))
    drafts.movedSeries = []
  }
  else {
    drafts.indicator = indicatorDraftToForm(visualization)
    drafts.indicatorColumnCheckedOn = drafts.resourceId
    drafts.indicatorColumnUnchecked = false
  }
  drafts.indicatorFromChart = null
  drafts.xAxisBeforeCircular = null
  drafts.class = visualization.content.class
  return 'applied'
}
