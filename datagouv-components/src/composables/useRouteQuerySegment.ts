import { computed } from 'vue'
import { useRouteQuery } from '@vueuse/router'
import { isSingleSegment } from '../functions/pathSegments'

// Reads a query value that gets interpolated into an API path, such as an organization id.
// The app mounting the component may not guard its routes, so a value that would leave its
// segment (see isSingleSegment) is read as absent. A repeated key, which comes as an array,
// is read as absent too: it names no single object.
//
// The check sits in a computed rather than in the `transform` of useRouteQuery: the route
// watcher of useRouteQuery skips a value whose transformed form equals the one it stores, so a
// rejected value that a link brought in would never be stored, and writing `undefined` would
// then be a no-op that leaves it in the URL.
export function useRouteQuerySegment(name: string) {
  const raw = useRouteQuery<string | string[] | null | undefined>(name)
  return computed<string | undefined>({
    get: () => typeof raw.value === 'string' && isSingleSegment(raw.value) ? raw.value : undefined,
    set: (value) => { raw.value = value },
  })
}
