import type { TranslationFunction } from '../composables/useTranslation'
import type { Chart, ChartForApi, DataSeries, SortDirection, XAxis, XAxisSortBy } from '../types/visualizations'

/** Maximum number of groups (X values) fetched and plotted for a chart. */
export const CHART_PAGE_SIZE = 50

/**
 * Order of the X values requested from tabular-api: it decides which groups
 * are fetched. A descending X sort asks for the last X values; a Y sort is
 * applied by the viewer on the fetched groups, so it does not change it.
 */
export function chartRequestSortDirection(chart: Chart | ChartForApi): SortDirection {
  return chart.content.x_axis.sort_x_by === 'axis_x' && chart.content.x_axis.sort_x_direction === 'desc' ? 'desc' : 'asc'
}

type DrawnSeriesFields = Pick<DataSeries, 'resource_id' | 'column_y' | 'column_x_name_override'>

export function seriesColumnX(serie: Pick<DataSeries, 'column_x_name_override'>, columnX: string): string {
  return serie.column_x_name_override ?? columnX
}

function isSeriesDrawn<S extends DrawnSeriesFields>(serie: S, columnX: string): serie is S & { column_y: string } {
  return !!seriesColumnX(serie, columnX) && !!serie.resource_id && !!serie.column_y
}

type ChartSeriesFields<S> = { x_axis: { column_x: string }, series: Array<S> }

/**
 * Without a chart X column nothing is requested, whatever a series' X override. Once the profiles
 * are known, `hasColumns` leaves out a series whose resource has none: it cannot be drawn.
 */
export function requestedSeriesOf<S extends DrawnSeriesFields>(chart: ChartSeriesFields<S>, hasColumns: (resourceId: string) => boolean = () => true): Array<{ serie: S & { column_y: string }, index: number }> {
  const columnX = chart.x_axis.column_x
  if (!columnX) return []
  return chart.series.flatMap((serie, index) => isSeriesDrawn(serie, columnX) && hasColumns(serie.resource_id) ? [{ serie, index }] : [])
}

export function firstDrawnSeriesIndex(chart: ChartSeriesFields<DrawnSeriesFields>, hasColumns: (resourceId: string) => boolean): number {
  return requestedSeriesOf(chart, hasColumns)[0]?.index ?? -1
}

/**
 * Stable key of the fields that drive the data fetched for a chart: presentation
 * fields (title, series type, Y axis, Y sort, limit…) are left out so that
 * changing them does not refetch. The X sort only counts through the request
 * direction.
 */
export function chartDataKey(chart: Chart | ChartForApi): string {
  return JSON.stringify({
    column_x: chart.content.x_axis.column_x,
    sort: chartRequestSortDirection(chart),
    series: chart.content.series.map(serie => ({
      resource_id: serie.resource_id,
      column_y: serie.column_y,
      aggregate_y: serie.aggregate_y,
      filters: serie.filters ?? null,
      column_x_name_override: serie.column_x_name_override ?? null,
    })),
  })
}

/**
 * Whether a series has more X values than the CHART_PAGE_SIZE fetched, from its first
 * page: api-tabular sends the total of a raw query but not of an aggregate, whose next
 * link it only sends when the next page has rows.
 */
export function groupsBeyondPage({ rowCount, aggregated, total, next }: {
  rowCount: number
  aggregated: boolean
  total?: number | undefined
  next?: string | null | undefined
}): boolean {
  if (rowCount < CHART_PAGE_SIZE) return false
  if (!aggregated && total !== undefined) return total > CHART_PAGE_SIZE
  return !!next
}

// With an X order the limit keeps the first values of the fetched extract,
// which are right; a Y order ranks only that extract, so it still warns.
export function chartTruncated({ limit, sort_x_by }: Pick<XAxis, 'limit' | 'sort_x_by'>, moreGroups: boolean): boolean {
  if (sort_x_by !== 'axis_y' && limit != null && limit <= CHART_PAGE_SIZE) return false
  return moreGroups
}

export function truncationWarning(xColumn: string, sortBy: XAxisSortBy | null, circular: boolean, t: TranslationFunction): string {
  const warning = sortBy === 'axis_y'
    ? t('Graphique tronqué : seules les {n} premières valeurs de {x} sont prises en compte, le tri et la sélection portent sur cet extrait. Ajoutez un filtre pour réduire le nombre de valeurs.', { n: CHART_PAGE_SIZE, x: xColumn })
    : t('Graphique tronqué : seules les {n} premières valeurs de {x} sont affichées. Ajoutez un filtre pour voir les autres valeurs.', { n: CHART_PAGE_SIZE, x: xColumn })
  return circular ? `${warning} ${t('Les parts portent sur les valeurs représentées.')}` : warning
}
