import { readonly, type Component } from 'vue'

import { RiEarthLine, RiMap2Line } from '@remixicon/vue'
import { useComponentsConfig } from '../config'
import { isOrganizationCertified } from './organizations'
import Archive from '../components/Icons/Archive.vue'
import Code from '../components/Icons/Code.vue'
import type { Dataset, DatasetV2 } from '../types/datasets'
import Documentation from '../components/Icons/Documentation.vue'
import Image from '../components/Icons/Image.vue'
import Link from '../components/Icons/Link.vue'
import Table from '../components/Icons/Table.vue'
import type { CommunityResource, Resource } from '../types/resources'
import type { TabularErrorType } from './previewErrors'
import { useTranslation } from '../composables/useTranslation'

export function getResourceFormatIcon(format: string): Component | null {
  switch (format?.trim()?.toLowerCase()) {
    case 'txt':
    case 'pdf':
    case 'rtf':
    case 'odt':
    case 'doc':
    case 'docx':
    case 'epub':
      return Documentation
    case 'json':
    case 'sql':
    case 'xml':
    case 'xsd':
    case 'shp':
    case 'kml':
    case 'kmz':
    case 'gpx':
    case 'shx':
    case 'ovr':
    case 'gpkg':
    case 'grib2':
    case 'dbf':
    case 'prj':
    case 'sqlite':
    case 'db':
    case 'sbn':
    case 'sbx':
    case 'cpg':
    case 'lyr':
    case 'owl':
    case 'dxf':
    case 'ics':
    case 'rdf':
    case 'ttl':
    case 'n3':
      return Code
    case 'tar':
    case 'gz':
    case 'tgz':
    case 'rar':
    case 'zip':
    case '7z':
    case 'xz':
    case 'bz2':
      return Archive
    case 'url':
      return Link
    case 'csv':
    case 'ods':
    case 'xls':
    case 'xlsx':
    case 'parquet':
    case 'csv.gz':
      return Table
    case 'geojson':
      return RiMap2Line
    case 'ogc:wfs':
    case 'ogc:wms':
    case 'wfs':
    case 'wms':
      return RiEarthLine
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
      return Image
    default:
      return null
  }
}

// Badge colors for the resource icon, keyed on the same format categorization as
// getResourceFormatIcon so tabular/geo/code/documentation stay consistent with the icon.
export function getResourceIconColor(format?: string | null): string {
  const icon = format ? getResourceFormatIcon(format) : null
  switch (icon) {
    case Table:
      return 'bg-[#c3fad5] text-[#18753c]'
    case RiMap2Line:
    case RiEarthLine:
      return 'bg-[#e6eefe] text-[#0063cb]'
    case Code:
      return 'bg-[#fce164] text-[#716043]'
    case Documentation:
      return 'bg-[#fee7fc] text-[#6e445a]'
    default:
      return 'bg-gray-100 text-gray-plain'
  }
}

export function getResourceTitleId(resource: Resource) {
  return 'resource-' + resource.id + '-title'
}

export const RESOURCE_TYPE = readonly(['main', 'documentation', 'update', 'api', 'code', 'other'] as const)
export type ResourceType = typeof RESOURCE_TYPE[number]

// Page size used by ResourceExplorer for its per-type resource fetches.
// Exported so consumers (e.g. the dataset page's `main` prefetch) can build a
// byte-for-byte identical cache key and let Nuxt dedupe the request.
export const RESOURCE_EXPLORER_PAGE_SIZE = 10

export const getResourceLabel = (type: ResourceType, count?: number) => {
  const { t } = useTranslation()
  switch (type) {
    case 'main':
      if (typeof count === 'number') {
        return t('Aucun fichier principal | 1 fichier principal | {n} fichiers principaux', count)
      }
      return t('Fichiers principaux')
    case 'documentation':
      if (typeof count === 'number') {
        return t('Aucun fichier de documentation | 1 fichier de documentation | {n} fichiers de documentation', count)
      }
      return t('Documentation')
    case 'update':
      if (typeof count === 'number') {
        return t('Aucune mise à jour | 1 mise à jour | {n} mises à jour', count)
      }
      return t('Mise à jour')
    case 'api':
      if (typeof count === 'number') {
        return t('Aucune API | 1 API | {n} API', count)
      }
      return t('API')
    case 'code':
      if (typeof count === 'number') {
        return t('Aucun fichier de code source | 1 fichier de code source | {n} fichiers de code source', count)
      }
      return t('Code source')
    case 'other':
      if (typeof count === 'number') {
        return t('Aucun autre fichier | 1 autre fichier | {n} autres fichiers', count)
      }
      return t('Autre')
  }
}

export const OGC_SERVICES_FORMATS = ['wfs', 'wms']

export const detectOgcService = (resource: Resource) => {
  // Detect OGC Services either based on format or a URL with GetCapabilities and known REQUEST type
  // Return the format if found else false
  if (resource.format) {
    const format = resource.format.replace(/^ogc:/, '')
    if (OGC_SERVICES_FORMATS.includes(format))
      return format
  }
  const url = resource.url.toLowerCase()
  if (url.includes('request=getcapabilities')) {
    for (const format of OGC_SERVICES_FORMATS)
      if (url.includes(`service=${format}`)) {
        return format
      }
  }
  return false
}

export function isCommunityResource(resource: Resource | CommunityResource): resource is CommunityResource {
  return 'organization' in resource || 'owner' in resource
}

export function getResourceExternalUrl(dataset: Dataset | DatasetV2 | Omit<Dataset, 'resources' | 'community_resources'>, resource: Resource | CommunityResource): string {
  return `${dataset.page}${isCommunityResource(resource) ? '/community-resources' : ''}?resource_id=${resource.id}`
}

export function isGeopfSynced(resource: Resource | CommunityResource): boolean {
  // 'error'/'timeout' produce no stored_data on cartes.gouv.fr so a failed push leaves nothing to protect.
  const pushStatus = resource.geopf?.push_status
  return pushStatus === 'pending' || pushStatus === 'done' || typeof resource.geopf?.offering_id === 'string'
}

export function resolveResourceExternalUrl<R extends Resource | CommunityResource>(
  dataset: Dataset | DatasetV2 | Omit<Dataset, 'resources' | 'community_resources'>,
  resource: R,
  override?: (resource: R) => string,
): string {
  return override ? override(resource) : getResourceExternalUrl(dataset, resource)
}

export function getResourceFilesize(resource: Resource): null | number {
  if (resource.filesize) return resource.filesize
  if ('analysis:content-length' in resource.extras) return resource.extras['analysis:content-length'] as number

  return null
}

const IMAGE_PREVIEW_FORMATS = ['png', 'jpg', 'jpeg', 'jpe', 'gif', 'webp'] as const

export function isImagePreviewFormat(format: string | undefined | null): boolean {
  if (!format) return false
  return IMAGE_PREVIEW_FORMATS.includes(format.toLowerCase() as typeof IMAGE_PREVIEW_FORMATS[number])
}

// Formats turned into an interactive table server-side. Source of truth is
// hydra's `data_formats/`: csv_like (Csv handling *.gz, Xls, Xlsx) and parquet
// both convert to a PostgreSQL table; hydra does not expose this list via its
// API yet (get it there before drifting).
const TABULAR_PIPELINE_FORMATS = ['csv', 'csv.gz', 'xls', 'xlsx', 'parquet']

export function isTabularPipelineFormat(format: string | undefined | null): boolean {
  if (!format) return false
  const normalized = format.toLowerCase()
  return TABULAR_PIPELINE_FORMATS.includes(normalized)
    || (normalized.endsWith('.gz') && TABULAR_PIPELINE_FORMATS.includes(normalized.slice(0, -3)))
}

// GeoJSON is the only source hydra turns into a pmtiles map. Used to detect a
// pmtiles-export failure beyond the `analysis:parsing:error` step (e.g. a source
// too large to download). The payload may be wrapped in .zip/.gz.
export function isPmtilesSourceFormat(format: string | undefined | null): boolean {
  if (!format) return false
  return format.toLowerCase().replace(/\.(zip|gz)$/, '') === 'geojson'
}

// Parsing errors are stored as `<step>:<message>`, where `<step>` names the
// analysis step that failed (e.g. `pmtiles_export`, `geojson_export`).

/** The analysis step that failed, or null when there is no parsing error. */
export function getParsingErrorStep(resource: Resource): string | null {
  const error = resource.extras['analysis:parsing:error']
  if (typeof error !== 'string' || !error) return null
  const [step] = error.split(':', 1)
  return step ?? null
}

/** The parsing error message without its `<step>:` prefix, or null when there is none. */
export function getParsingErrorMessage(resource: Resource): string | null {
  const error = resource.extras['analysis:parsing:error']
  if (typeof error !== 'string' || !error) return null
  const colon = error.indexOf(':')
  return colon === -1 ? error : error.slice(colon + 1)
}

// Geo/format export steps run *after* the tabular table has been built, so a
// failure here (e.g. a huge geometry timing out the pmtiles export) leaves the
// tabular data fully usable and must not disable the tabular explorer.
const NON_TABULAR_PARSING_ERROR_STEPS = ['pmtiles_export', 'geojson_export']

/**
 * Whether the resource's parsing error prevents reading its tabular data.
 * Only errors from the tabular parsing itself are fatal; downstream geo/format
 * export failures are not.
 */
export function hasTabularParsingError(resource: Resource): boolean {
  const step = getParsingErrorStep(resource)
  return step !== null && !NON_TABULAR_PARSING_ERROR_STEPS.includes(step)
}

// What hydra writes in `analysis:error` when the file exceeds its download size cap.
export const FILE_TOO_LARGE_ERROR = 'File too large to download'
// What hydra writes in `analysis:error` when a gzipped file is too large once decompressed.
const DECOMPRESSED_FILE_TOO_LARGE_ERROR = 'Decompressed file too large'

/**
 * Archives hydra looks for a table in: the single tabular file of a zip, a gzipped file.
 * An archive of a known non-tabular format (`shp.zip`, `tar.gz`) never gets one.
 */
export function isTabularArchiveFormat(format: string | undefined | null): boolean {
  if (!format) return false
  const normalized = format.toLowerCase()
  return ['zip', 'gz', 'gzip', 'txt.zip', 'tsv.zip', 'txt.gz', 'tsv.gz'].includes(normalized)
    || (normalized.endsWith('.zip') && isTabularPipelineFormat(normalized.slice(0, -4)))
}

/**
 * Why the file has no table (hence no table in Données and no API), or null when it has one.
 * This is the one place that decides it; `getPreviewErrorType` reads the same extras to
 * explain a preview that fails at runtime.
 */
export function whyNoTable(resource: Resource, config: { tabularApiUrl?: string | null, tabularAllowRemote?: boolean }): TabularErrorType | null {
  const extras = resource.extras
  const tableIsBuilt = !!extras['analysis:parsing:parsing_table']
  // `analysis:parsing:error` is `<step>:<message>`: only a tabular step breaks the table,
  // not a later map export.
  const tableIsBroken = hasTabularParsingError(resource)
  // The tabular API purges the table when the source dies, while `parsing_table` stays set.
  const sourceStatus = extras['check:status']
  const sourceIsDead = typeof sourceStatus === 'number' && sourceStatus >= 400
  const isServedHere = config.tabularAllowRemote || resource.filetype === 'file'

  if (config.tabularApiUrl && tableIsBuilt && !tableIsBroken && !sourceIsDead && isServedHere) {
    return null
  }

  const mayHoldTable = isTabularPipelineFormat(resource.format) || isTabularArchiveFormat(resource.format)

  // Whatever else hydra reports on such a file (e.g. its download size cap), fixing it would not bring a table.
  if (!mayHoldTable && !tableIsBuilt && !tableIsBroken) {
    return 'unsupported_format'
  }
  if (!isServedHere) {
    return 'remote'
  }
  if (sourceIsDead || extras['check:available'] === false) {
    return 'unavailable'
  }
  // A file of another format only gets here with a table hydra built or broke anyway.
  const isTooLarge = extras['analysis:error'] === FILE_TOO_LARGE_ERROR || extras['analysis:error'] === DECOMPRESSED_FILE_TOO_LARGE_ERROR
  if (isTooLarge && mayHoldTable) {
    return 'too_large'
  }
  if (tableIsBroken) {
    // Hydra also reports extraction, database and export failures in parsing:error.
    const step = getParsingErrorStep(resource)
    return step === 'csv_detective' || step === 'parquet_analysis' || step === 'tabular' ? 'malformed' : 'unknown'
  }
  if (extras['analysis:error']) {
    return 'unknown'
  }
  // Nothing explains why an archive holds no table: it may not hold a single tabular file.
  if (isTabularArchiveFormat(resource.format) && !tableIsBuilt) {
    return 'unsupported_format'
  }
  return 'not_analysed'
}

const LINK_FORMATS = ['url', 'doi', 'www:link', 'www:link-1.0-http--link', 'www:link-1.0-http--partners', 'www:link-1.0-http--related', 'www:link-1.0-http--samples']

/** A page to visit rather than a file. */
export function isLinkResource(resource: Resource): boolean {
  return LINK_FORMATS.includes(resource.format)
}

/** An API its certified producer documents (an OpenAPI description in `apidocUrl`). */
export function hasDocumentedApi(resource: Resource, dataset: Dataset | DatasetV2): boolean {
  return isOrganizationCertified(dataset.organization) && !!resource.extras['apidocUrl']
}

/** A link, an OGC service or a documented API: none is a file to build a table or an API from. */
export function isServiceOrLink(resource: Resource, dataset: Dataset | DatasetV2): boolean {
  return isLinkResource(resource) || !!detectOgcService(resource) || hasDocumentedApi(resource, dataset)
}

export function hasFormat(resource: Resource, format: string): boolean {
  return resource.format?.toLowerCase() === format
}

type AnalysedResource = Pick<Resource, 'extras' | 'last_modified'>

/** When the last analysis of the file ended, i.e. the date of the data its preview and conversions show. */
export function getParsingFinishedAt(resource: AnalysedResource): string | undefined {
  const finishedAt = resource.extras['analysis:parsing:finished_at']
  return typeof finishedAt === 'string' && finishedAt ? finishedAt : undefined
}

/** Whether the file changed since its last analysis, so its preview shows older data. */
export function isParsingStale(resource: AnalysedResource): boolean {
  const finishedAt = getParsingFinishedAt(resource)
  if (!finishedAt || !resource.last_modified) return false
  return new Date(resource.last_modified).getTime() > new Date(finishedAt).getTime()
}

type CorsStatus = 'allowed' | 'blocked' | 'unknown'

export const getResourceCorsStatus = (resource: Resource): CorsStatus => {
  const extras = resource.extras
  if (!extras || !('check:cors:allow-origin' in extras)) {
    return 'unknown'
  }

  const allowOrigin = extras['check:cors:allow-origin'] as string | undefined
  const rawMethods = extras['check:cors:allow-methods'] as string | undefined

  // Check if allow-origin is '*' or contains one of our trusted domains
  const config = useComponentsConfig()
  const trustedDomains = config.trustedDomains ?? []
  const hasPublicCors = allowOrigin === '*'
  const hasSpecificCors = allowOrigin
    ? trustedDomains.some((domain) => {
        try {
          const hostname = new URL(allowOrigin).hostname
          return hostname === domain || hostname.endsWith(`.${domain}`)
        }
        catch {
          return false
        }
      })
    : false

  const isOriginAllowed = hasPublicCors || hasSpecificCors

  // Ensure GET method is allowed
  const allowedMethods = rawMethods
    ? rawMethods.split(',').map(m => m.trim().toUpperCase())
    : []
  const supportsGet = allowedMethods.length === 0 || allowedMethods.some(m => m === '*' || m === 'GET')

  return isOriginAllowed && supportsGet ? 'allowed' : 'blocked'
}
