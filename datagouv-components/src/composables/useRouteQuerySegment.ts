import { useRouteQuery } from '@vueuse/router'
import { isSingleSegment } from '../functions/pathSegments'

// Reads a query value that gets interpolated into an API path, such as an organization id.
// The app mounting the component may not guard its routes, so a value that would leave its
// segment (see isSingleSegment) is read as absent. A repeated key, which comes as an array,
// is read as absent too: it names no single object.
export function useRouteQuerySegment(name: string) {
  return useRouteQuery<string | string[] | undefined, string | undefined>(name, undefined, {
    transform: {
      get: value => typeof value === 'string' && isSingleSegment(value) ? value : undefined,
      set: value => value,
    },
  })
}
