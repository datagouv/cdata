import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useComponentsConfig } from '../config'
import { getGeneratedFormats, getWfsExportFormats } from '../functions/resourceCapabilities'
import { getResourceTabs } from '../functions/resourceTabs'
import { detectOgcService, isLinkResource, whyNoTable } from '../functions/resources'
import type { Dataset, DatasetV2 } from '../types/datasets'
import type { Resource, WfsMetadata } from '../types/resources'

export function useResourceCapabilities(
  resource: MaybeRefOrGetter<Resource>,
  dataset: MaybeRefOrGetter<Dataset | DatasetV2>,
) {
  const config = useComponentsConfig()

  // Whether opening the resource shows its content (a map, a preview, a table), not just
  // its metadata. A link resource is only ever meant to be visited, exploring
  // nothing in product — the eye badge in lists must not claim otherwise.
  const hasPreview = computed(() => {
    const r = toValue(resource)
    if (isLinkResource(r)) {
      return false
    }
    const { tabs } = getResourceTabs(r, {
      dataset: toValue(dataset),
      tabularApiUrl: config.tabularApiUrl,
      tabularAllowRemote: config.tabularAllowRemote,
      layout: 'accordion',
    })
    return tabs.some(tab => (tab.key === 'map' || tab.key === 'preview' || tab.key === 'data') && tab.status === 'content')
  })

  const hasTabularData = computed(() => !whyNoTable(toValue(resource), config))

  const ogcService = computed(() => detectOgcService(toValue(resource)))

  const generatedFormats = computed(() => getGeneratedFormats(toValue(resource), config.tabularApiUrl))

  const wfsFormats = computed(() => {
    return getWfsExportFormats(toValue(resource))
  })

  const defaultWfsProjection = computed<string | null>(() => {
    const r = toValue(resource)
    const wfsMetadata = r.extras['analysis:parsing:ogc_metadata'] as WfsMetadata | null
    if (!wfsMetadata || wfsMetadata.format !== `wfs`) return null
    return wfsMetadata?.detected_layer?.default_crs ?? null
  })

  const isResourceUrl = computed(() => isLinkResource(toValue(resource)))

  return {
    hasPreview,
    hasTabularData,
    ogcService,
    generatedFormats,
    wfsFormats,
    defaultWfsProjection,
    isResourceUrl,
  }
}
