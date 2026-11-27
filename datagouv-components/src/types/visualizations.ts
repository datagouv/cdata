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

export type DataSeriesType = 'line' | 'histogram'

export type DataSeries = {
  type: DataSeriesType
  column_y: string
  aggregate_y: TabularAggregateType | null
  resource_id: string
  column_x_name_override: string | null
  filters: GenericFilter | null
}

// Type for form where aggregate_y can be empty string for select binding
export type DataSeriesForm = Omit<DataSeries, 'aggregate_y'> & { aggregate_y: TabularAggregateType | '' | null }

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

export type Chart = VisualizationBase & {
  class: 'Chart'
  x_axis: XAxis
  y_axis: YAxis
  series: Array<DataSeries>
}

export type Indicator = VisualizationBase & {
  class: 'Indicator'
  resource_id: string
  column: string | null
  aggregate: TabularAggregateType
  filters: GenericFilter | null
  unit: string | null
  unit_position: UnitPosition | null
}

// A class this version does not render yet: udata can ship a type before cdata.
// `string & {}` keeps it apart from 'Chart', so a Chart is only reached through `isChart`.
export type UnsupportedVisualization = VisualizationBase & { class: string & {} }

export type Visualization = Chart | Indicator | UnsupportedVisualization

// The classes this version renders
export type VisualizationClass = Chart['class'] | Indicator['class']

export type ChartForApi = OwnedWithId & Pick<Chart, 'class' | 'title' | 'description' | 'private' | 'x_axis' | 'y_axis' | 'series' | 'extras'>

export type IndicatorForApi = OwnedWithId & Pick<Indicator, 'class' | 'title' | 'description' | 'private' | 'resource_id' | 'column' | 'aggregate' | 'filters' | 'unit' | 'unit_position' | 'extras'>

export type VisualizationForApi = ChartForApi | IndicatorForApi

export type ChartForm = Omit<ChartForApi, 'class' | 'x_axis' | 'series' | 'owner' | 'organization'> & {
  owned: OwnedWithId
  x_axis: XAxisForm
  series: Array<DataSeriesForm>
  chart_type?: DataSeriesType | null
  filter: GenericFilter | null
}

/** `resource_id` is `''` until a resource is chosen, `unit` `''` without a unit. */
export type IndicatorForm = Omit<IndicatorForApi, 'class' | 'owner' | 'organization' | 'unit'> & { owned: OwnedWithId, unit: string }

/** `values`: distinct values in the profile, a missing value counting as one. */
export type ColumnDefinition = { name: string, type: ColumnType, min?: number, max?: number, values?: number }
export type ColumnsDefinition = Record<string, Array<ColumnDefinition>>
