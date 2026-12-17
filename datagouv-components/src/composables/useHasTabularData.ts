import { useComponentsConfig } from '../config'
import { whyNoTable } from '../functions/resources'
import type { Resource } from '../types/resources'

/**
 * Composable to determine if a resource has tabular data: a table preview, a data
 * structure and an API.
 *
 * @returns A function to check if a resource has tabular data.
 */
export const useHasTabularData = () => {
  const config = useComponentsConfig()

  return (resource: Resource) => !whyNoTable(resource, config)
}
