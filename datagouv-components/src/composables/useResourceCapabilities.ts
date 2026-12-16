import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useComponentsConfig } from '../config'
import { isOrganizationCertified } from '../functions/organizations'
import { getGeneratedFormats, getWfsExportFormats } from '../functions/resourceCapabilities'
import { getTabularErrorType } from '../functions/previewErrors'
import { detectOgcService, getParsingErrorMessage, getParsingErrorStep, isImagePreviewFormat, isPmtilesSourceFormat } from '../functions/resources'
import type { Dataset, DatasetV2 } from '../types/datasets'
import type { Resource, WfsMetadata } from '../types/resources'
import { useHasTabularData } from './useHasTabularData'
import { useTranslation } from './useTranslation'

const URL_FORMATS = ['url', 'doi', 'www:link', 'www:link-1.0-http--link', 'www:link-1.0-http--partners', 'www:link-1.0-http--related', 'www:link-1.0-http--samples']

// Which preview the data tab shows. Single source of truth: the viewer renders it and
// the skeleton picks the matching placeholder shape, so each holding its own copy of
// this precedence would let the two drift apart.
export type PreviewKind = 'json' | 'pdf' | 'xml' | 'image' | 'datafair' | 'openapi' | 'tabular' | 'url' | 'unavailable'

export function useResourceCapabilities(
  resource: MaybeRefOrGetter<Resource>,
  dataset: MaybeRefOrGetter<Dataset | DatasetV2>,
) {
  const config = useComponentsConfig()
  const { t } = useTranslation()
  const checkTabularData = useHasTabularData()

  const hasTabularData = computed(() => {
    const r = toValue(resource)
    return checkTabularData(r)
  })

  const hasPmtiles = computed(() => {
    const r = toValue(resource)
    return r.extras['analysis:parsing:pmtiles_url'] || r.format === 'pmtiles'
  })

  const hasDatafairPreview = computed(() => {
    const d = toValue(dataset)
    const r = toValue(resource)
    return isOrganizationCertified(d.organization) && r.extras['datafairEmbed']
  })

  const hasOpenAPIPreview = computed(() => {
    const d = toValue(dataset)
    const r = toValue(resource)
    return isOrganizationCertified(d.organization) && r.extras['apidocUrl']
  })

  const ogcService = computed(() => detectOgcService(toValue(resource)))
  const ogcWms = computed(() => ogcService.value === 'wms')

  const hasMap = computed(() => !!hasPmtiles.value || ogcWms.value)

  // The map is built from a pmtiles export; when that export fails we still want
  // to show the Carte tab, but with the reason it could not be generated.
  const hasPmtilesError = computed(() => {
    const r = toValue(resource)
    if (getParsingErrorStep(r) === 'pmtiles_export') return true
    return r.extras['analysis:error'] === 'File too large to download' && isPmtilesSourceFormat(r.format)
  })
  const pmtilesError = computed(() => hasPmtilesError.value ? getParsingErrorMessage(toValue(resource)) : null)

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

  const isResourceUrl = computed(() => URL_FORMATS.includes(toValue(resource).format))

  // A dedicated preview always wins over the interactive table: a PDF that also
  // carries a parsing table is a PDF first.
  const previewKind = computed<PreviewKind>(() => {
    const format = toValue(resource).format?.toLowerCase()
    if (isResourceUrl.value) return 'url'
    if (format === 'json') return 'json'
    if (format === 'pdf') return 'pdf'
    if (format === 'xml') return 'xml'
    if (isImagePreviewFormat(format)) return 'image'
    if (hasDatafairPreview.value) return 'datafair'
    if (hasOpenAPIPreview.value) return 'openapi'
    if (hasTabularData.value) return 'tabular'
    return 'unavailable'
  })

  // Whether opening the resource shows its content (a preview or a map), not just
  // its metadata. A link resource is only ever meant to be visited, exploring
  // nothing in product — the eye badge in lists must not claim otherwise.
  const hasPreview = computed(() => (previewKind.value !== 'unavailable' && previewKind.value !== 'url') || hasMap.value)

  // Why there is no API, or null when there is one.
  const apiErrorType = computed(() => hasTabularData.value ? null : getTabularErrorType(toValue(resource), config.tabularAllowRemote))

  // Why the data tab has nothing to show. Undefined when it has a preview, which
  // diagnoses its own failures.
  const previewErrorType = computed(() => previewKind.value === 'unavailable' ? apiErrorType.value ?? undefined : undefined)

  // A link, an OGC service or a documented API is no file to generate an API from:
  // saying that the API is unavailable would be misleading.
  const hasApiTab = computed(() => hasTabularData.value || !(isResourceUrl.value || ogcService.value || hasOpenAPIPreview.value))

  // There is always a preview tab (data or map), and an API one for files: with nothing to show, they say why.
  const tabsOptions = computed(() => {
    const r = toValue(resource)
    const options = []

    const dataTab = { key: 'data', label: t('Aperçu') }
    const mapTab = { key: 'map', label: t('Carte') }

    // The map is the most visual preview: when it is available, show it first. When
    // it failed, it only comes first if there is no other preview to land on.
    if (hasMap.value || (hasPmtilesError.value && previewKind.value === 'unavailable')) {
      options.push(mapTab)
      // The map is the only preview of a format that cannot have a table.
      if (previewErrorType.value !== 'unsupported_format') options.push(dataTab)
    }
    else if (hasPmtilesError.value) {
      options.push(dataTab, mapTab)
    }
    else {
      options.push(dataTab)
    }

    if (hasTabularData.value) {
      options.push({ key: 'data-structure', label: t('Structure des données') })
    }

    if (r.description) {
      options.push({ key: 'description', label: t('Description') })
    }

    options.push({ key: 'metadata', label: t('Métadonnées') })

    if (hasApiTab.value) {
      options.push({ key: 'api', label: t('API') })
    }

    return options
  })

  // An unsupported format has no preview to expect: do not open on the tab saying so.
  const defaultTabKey = computed(() => tabsOptions.value.find(tab => tab.key !== 'data' || previewErrorType.value !== 'unsupported_format')?.key)

  return {
    previewKind,
    previewErrorType,
    apiErrorType,
    hasPreview,
    hasTabularData,
    hasPmtiles,
    hasPmtilesError,
    pmtilesError,
    hasDatafairPreview,
    hasOpenAPIPreview,
    ogcService,
    ogcWms,
    generatedFormats,
    wfsFormats,
    defaultWfsProjection,
    isResourceUrl,
    tabsOptions,
    defaultTabKey,
  }
}
