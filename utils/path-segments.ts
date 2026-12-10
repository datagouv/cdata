import { isSingleSegment } from '@datagouv/components-next'
import type { LocationQuery, RouteParams } from 'vue-router'

// Pages build their API calls by interpolating route params and ids from the query into a
// path (`/api/2/datasets/${route.params.did}/`): each of those values must stay one segment
// (see isSingleSegment). The components of the library guard the query values they read
// themselves, since other apps mount them; this guard covers the pages of cdata.

// The query keys whose value a page interpolates into an API path. The other query values
// stay out of it, as they legitimately carry slashes (`next`, `q`, `schema`, `redirect_uri`,
// the filters of the tabular and Grist pages…): a new key that cdata interpolates into a path
// must be added here, including one read by a component of the library. The component reads
// such a value as absent (useRouteQuerySegment), for the apps mounting it without this
// middleware; cdata answers 404 instead, as no real link produces one.
const PATH_QUERY_KEYS = new Set(['dataset', 'dataset_id', 'dataservice_id', 'resource_id', 'discussion_id', 'organization', 'geozone'])

export function routeBreaksOutOfSegments(params: RouteParams, query: LocationQuery): boolean {
  // A catch-all param is an array of segments: each one must stay a segment.
  const paramValues = Object.values(params).flat()
  // A repeated query key comes as an array, which interpolates as `a,b`.
  const queryValues = Object.entries(query)
    .filter(([key]) => PATH_QUERY_KEYS.has(key))
    .flatMap(([, value]) => value)
    .filter(value => value !== null)
  return [...paramValues, ...queryValues].some(value => !isSingleSegment(value))
}
