import type { TabularAggregateType } from '../functions/tabularApi'
import type { Owned, OwnedWithId } from './owned'
import type { ColumnType } from '../components/TabularExplorer/types'

// Mirrors the choices of Filter.condition in udata (core/visualizations/models.py).
export const FILTER_CONDITIONS = ['exact', 'differs', 'is_null', 'is_not_null', 'greater', 'less', 'strictly_greater', 'strictly_less'] as const
export type FilterCondition = typeof FILTER_CONDITIONS[number]
export type Filter = {
  _cls: 'Filter'
  column: string
  condition: FilterCondition
  value: string | null
}

export type AndFilters = {
  _cls: 'AndFilters'
  filters: Array<Filter | OrFilters>
}

export type OrFilters = {
  _cls: 'OrFilters'
  filters: Array<Filter | AndFilters>
}

export type GenericFilter = Filter | AndFilters | OrFilters

export type XAxisType = 'discrete' | 'continuous'

export type XAxisSortBy = 'axis_x' | 'axis_y'

export type SortDirection = 'asc' | 'desc'

export type XAxis = {
  column_x: string
  sort_x_by: XAxisSortBy | null
  sort_x_direction: SortDirection | null
  type: XAxisType
  limit: number | null
}

export type CombinedSort = '' | 'axis_x-asc' | 'axis_x-desc' | 'axis_y-asc' | 'axis_y-desc'

export type XAxisForm = Omit<XAxis, 'sort_x_by' | 'sort_x_direction'> & { sort_combined: CombinedSort }

export type UnitPosition = 'prefix' | 'suffix'

export type YAxis = {
  min: number | null
  max: number | null
  label: string | null
  unit: string | null
  unit_position: UnitPosition | null
}

export type DataSeriesType = 'line' | 'histogram' | 'area' | 'pie' | 'donut'

export type DataSeries = {
  type?: DataSeriesType | null
  column_y?: string | null
  aggregate_y: TabularAggregateType | null
  resource_id: string
  column_x_name_override: string | null
  filters: GenericFilter | null
}

// Type for form where aggregate_y can be empty string for select binding
export type DataSeriesForm = Omit<DataSeries, 'aggregate_y' | 'column_y'> & { column_y: string, aggregate_y: TabularAggregateType | '' | null }

export type VisualizationBase = Owned & {
  id: string
  title: string
  slug: string
  description: string
  private: boolean
  created_at: string
  last_modified: string
  deleted_at: string | null
  image: string | null
  uri: string
  page: string
  extras: Record<string, unknown>
  permissions: { delete: boolean, edit: boolean, read: boolean }
  metrics: {
    views: number
  }
}

export type ChartContent = {
  class: 'Chart'
  x_axis: XAxis
  y_axis?: YAxis | null
  series: Array<DataSeries>
}

export type IndicatorContent = {
  class: 'Indicator'
  resource_id: string
  column: string | null
  aggregate: TabularAggregateType
  filters: GenericFilter | null
  unit: string | null
  unit_position: UnitPosition | null
}

// udata can ship a class before cdata renders it; `string & {}` keeps it from narrowing to 'Chart'.
export type UnsupportedContent = { class: string & {} }

export type VisualizationContent = ChartContent | IndicatorContent | UnsupportedContent

export type Chart = VisualizationBase & { content: ChartContent }

export type Indicator = VisualizationBase & { content: IndicatorContent }

export type UnsupportedVisualization = VisualizationBase & { content: UnsupportedContent }

export type Visualization = Chart | Indicator | UnsupportedVisualization

export type VisualizationClass = ChartContent['class'] | IndicatorContent['class']

type ForApi<T extends VisualizationBase> = OwnedWithId & Pick<T, 'title' | 'description' | 'private' | 'extras'> & { content: T extends { content: infer C } ? C : never }

export type ChartForApi = ForApi<Chart>

export type IndicatorForApi = ForApi<Indicator>

export type VisualizationForApi = ChartForApi | IndicatorForApi

type FormBase = Pick<VisualizationBase, 'title' | 'description' | 'private' | 'extras'> & { owned: OwnedWithId }

export type ChartForm = FormBase & {
  x_axis: XAxisForm
  y_axis: YAxis
  series: Array<DataSeriesForm>
  chart_type?: DataSeriesType | null
  filter: GenericFilter | null
}

/** `resource_id` is `''` until a resource is chosen, `unit` `''` without a unit. */
export type IndicatorForm = FormBase & Omit<IndicatorContent, 'class' | 'unit'> & { unit: string }

// Producer, privacy and extras belong to the visualization, whatever its type: a draft of one type leaves them out.
type VisualizationFormFields = 'owned' | 'private' | 'extras'
export type ChartDraftForm = Omit<ChartForm, VisualizationFormFields>
export type IndicatorDraftForm = Omit<IndicatorForm, VisualizationFormFields>

/** `values`: distinct values in the profile, a missing value counting as one. */
export type ColumnDefinition = { name: string, type: ColumnType, min?: number, max?: number, values?: number }
export type ColumnsDefinition = Record<string, Array<ColumnDefinition>>
/** Rows of each series, aligned on `chart.content.series`; `null` for a series not requested or whose request failed. */
export type ChartSeriesData = Array<Array<Record<string, unknown>> | null>
