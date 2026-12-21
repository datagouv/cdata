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

  // A link alone is not explorable, but a WMS link also opens a map.
  const hasPreview = computed(() => {
    const r = toValue(resource)
    const { tabs } = getResourceTabs(r, {
      dataset: toValue(dataset),
      tabularApiUrl: config.tabularApiUrl,
      tabularAllowRemote: config.tabularAllowRemote,
      layout: 'accordion',
    })
    return tabs.some(tab => tab.status === 'content'
      && (tab.key === 'map' || tab.key === 'data' || (tab.key === 'preview' && !isLinkResource(r))))
  })

  const hasTabularData = computed(() => !whyNoTable(toValue(resource), config))

  const ogcService = computed(() => detectOgcService(toValue(resource)))

  const generatedFormats = computed(() => getGeneratedFormats(toValue(resource), hasTabularData.value ? config.tabularApiUrl : undefined))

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
