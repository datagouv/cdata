// See isSingleSegment in datagouv-components/src/functions/pathSegments.ts, and the keys
// checked in utils/path-segments.ts: a page receiving such a value would call another API endpoint
// than the one it was written for. No real link produces one, so the page does not exist.
export default defineNuxtRouteMiddleware((to) => {
  if (routeBreaksOutOfSegments(to.params, to.query)) {
    // Fatal so that a client-side navigation (a `next` followed after login) shows the
    // 404 page too, instead of being cancelled without a word.
    return abortNavigation(createError({ statusCode: 404, statusMessage: 'Page Not Found', fatal: true }))
  }
})
