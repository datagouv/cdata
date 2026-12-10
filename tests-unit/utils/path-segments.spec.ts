import { describe, expect, it } from 'vitest'
import { routeBreaksOutOfSegments } from '~/utils/path-segments'

describe('routeBreaksOutOfSegments', () => {
  it('accepts ids, slugs, tokens and catch-all segments', () => {
    expect(routeBreaksOutOfSegments(
      { did: 'mon-jeu-de-donnees', token: 'Ijg2YjQi.aBcD_e-f', slug: ['a', 'b'] },
      { resource_id: '0b6f0f7c-1c51-4a3e-9d3e-5c1a3c8f0e2d' },
    )).toBe(false)
  })

  it.each([
    'abc/extras',
    // The URL parser reads it as a slash.
    'abc\\extras',
    // udata decodes it once more before routing: a link written with `%252F`.
    'abc%2Fextras',
    'abc%2fextras',
    // The URL parser drops tabs, which rebuilds the separator.
    'abc%2\tFextras',
    // The rest of the path becomes the query or the fragment.
    'abc?x',
    'abc#x',
    // ufo, which builds the `$fetch` URL, ends the path at a line terminator: the page of
    // the Sentry report fetched `/api/1/reuses/` and rendered the listing as a reuse.
    '\npizza-s5:pizza=pizza',
    'abc\rx',
    'abc\u2028x',
    'abc\u2029x',
  ])('rejects the param %j, which opens another segment', (did) => {
    expect(routeBreaksOutOfSegments({ did }, {})).toBe(true)
  })

  it.each(['.', '..', '%2e%2e', '%2E.', '.\t.', '..\t', '\t.'])('rejects the param %j, which the URL parser resolves', (did) => {
    expect(routeBreaksOutOfSegments({ did }, {})).toBe(true)
  })

  it.each(['abc..def', '.hidden', 'abc%5Cextras', 'abc%3Fx'])('accepts the param %s, which stays in its segment', (did) => {
    expect(routeBreaksOutOfSegments({ did }, {})).toBe(false)
  })

  it('rejects a catch-all segment carrying a slash', () => {
    expect(routeBreaksOutOfSegments({ slug: ['a', 'b/c'] }, {})).toBe(true)
  })

  it('rejects an id from the query climbing up the path', () => {
    expect(routeBreaksOutOfSegments({}, { resource_id: '../../2/datasets/abc/extras' })).toBe(true)
  })

  it('rejects a repeated id key whose second value breaks out', () => {
    expect(routeBreaksOutOfSegments({}, { dataset_id: ['abc', 'abc%2Fextras'] })).toBe(true)
  })

  it('rejects an organization from the query climbing up the path', () => {
    expect(routeBreaksOutOfSegments({}, { organization: '../../2/datasets/abc/extras' })).toBe(true)
  })

  // The zone of the search pages, loaded by GeozoneSelect from `/api/1/spatial/zone/<id>/`.
  it('rejects a geozone from the query climbing up the path', () => {
    expect(routeBreaksOutOfSegments({}, { geozone: '../../../2/datasets/abc/extras' })).toBe(true)
  })

  it('accepts a geozone id', () => {
    expect(routeBreaksOutOfSegments({}, { geozone: 'fr:region:11' })).toBe(false)
  })

  // The dataset of /design/cards: `encodeURIComponent` keeps the slash, udata decodes its `%2F`.
  it('rejects a dataset from the query opening another segment', () => {
    expect(routeBreaksOutOfSegments({}, { dataset: 'abc/extras' })).toBe(true)
  })

  it('leaves the query values that are not interpolated into a path alone', () => {
    expect(routeBreaksOutOfSegments({}, {
      next: '/datasets/abc',
      q: 'a/b',
      schema: 'etalab/schema-irve-statique',
      redirect_uri: 'https://example.org/callback',
      utm_id: 'newsletter/2026-11',
      dataset_id: null,
    })).toBe(false)
  })
})
