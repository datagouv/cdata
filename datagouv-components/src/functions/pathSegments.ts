// An id read from the URL often ends up interpolated into an API path
// (`/api/1/organizations/${id}/`). The router hands it decoded, so `abc%2Fextras` arrives as
// `abc/extras` and the call lands on `/api/1/organizations/abc/extras/`, another endpoint
// whose JSON gets rendered as if it were the expected object. A value meant to fill one
// segment must therefore never open another one, wherever it gets turned into a `/`: the URL
// parser reads `\` as one, and udata decodes `%2F` once more before routing (a link written
// with `%252F`). Nor may it end the path: after a `?` or a `#`, the rest of the template is
// lost and a parent endpoint answers. A line terminator ends it too, before the URL parser
// ever sees it, on any call that carries a query (`lang`, which the `$fetch` of the library and
// the `$api` of cdata add to every call): ufo's `parseURL` reads the path of the absolute URL
// with a `(.*)`, which stops at a line terminator.
const SEGMENT_SEPARATOR = /[/\\?#\n\r\u2028\u2029]|%2f/i

// Nor may it be a `.` or `..` segment: the URL parser resolves those before the request is
// sent, whether the dots are encoded or not.
const DOT_SEGMENT = /^(?:\.|%2e){1,2}$/i

// The URL parser drops tabs before reading the path, so they can neither hide a separator
// (`%2\tF`) nor a dot segment (`.\t.`). It drops line breaks too, but those must stay: they
// are separators themselves, ufo cutting the path before the URL parser runs.
export function isSingleSegment(value: string): boolean {
  const parsed = value.replace(/\t/g, '')
  return !SEGMENT_SEPARATOR.test(parsed) && !DOT_SEGMENT.test(parsed)
}
