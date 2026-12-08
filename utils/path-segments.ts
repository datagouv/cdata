import type { LocationQuery, RouteParams } from 'vue-router'

// Pages build their API calls by interpolating route params and ids from the query into a
// path (`/api/2/datasets/${route.params.did}/`). The router hands those values decoded, so
// `/datasets/abc%2Fextras` reaches the page as `abc/extras` and the call lands on
// `/api/2/datasets/abc/extras/`, a JSON the dataset owner writes freely, rendered as if it
// were the dataset. A value meant to fill one segment must therefore never open another
// one, wherever it gets turned into a `/`: the URL parser reads `\` as one, and udata
// decodes `%2F` once more before routing (a link written with `%252F`). Nor may it end the
// path: after a `?` or a `#`, the rest of the template is lost and a parent endpoint answers.
// A line terminator ends it too, before the URL parser ever sees it: to add the query
// (`lang`, on every call of plugins/api.ts), ufo parses the absolute URL with a `.` that
// stops at one.
const SEGMENT_SEPARATOR = /[/\\?#\n\r\u2028\u2029]|%2f/i

// Nor may it be a `.` or `..` segment: the URL parser resolves those before the request is
// sent, whether the dots are encoded or not.
const DOT_SEGMENT = /^(?:\.|%2e){1,2}$/i

// The URL parser drops tabs before reading the path, so they can neither hide a separator
// (`%2\tF`) nor a dot segment (`.\t.`). It drops line breaks too, but those must stay: they
// are separators themselves, ufo cutting the path before the URL parser runs.
function isSingleSegment(value: string): boolean {
  const parsed = value.replace(/\t/g, '')
  return !SEGMENT_SEPARATOR.test(parsed) && !DOT_SEGMENT.test(parsed)
}

// The query keys whose value a page interpolates into an API path. The other query values
// stay out of it, as they legitimately carry slashes (`next`, `q`, `schema`, `redirect_uri`,
// the filters of the tabular and Grist pages…): a new key interpolated into a path must be
// added here.
const PATH_QUERY_KEYS = new Set(['dataset', 'dataset_id', 'dataservice_id', 'resource_id', 'discussion_id', 'organization'])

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
