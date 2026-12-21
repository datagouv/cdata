import { defineAsyncComponent, type Component } from 'vue'
import ApiTabView from '../components/ResourceAccordion/ApiTabView.vue'
import DataStructure from '../components/ResourceAccordion/DataStructure.vue'
import Downloads from '../components/ResourceAccordion/Downloads.vue'
import Metadata from '../components/ResourceAccordion/Metadata.vue'
import PdfTabView from '../components/ResourceAccordion/PdfTabView.vue'
// The accordion's table: a first page of rows, without the explorer's filters and toolbar.
import AccordionTable from '../components/ResourceAccordion/Preview.vue'
import PreviewError from '../components/ResourceAccordion/PreviewError.vue'
import UrlPreview from '../components/ResourceAccordion/UrlPreview.vue'
import DataStructureTabView from '../components/ResourceExplorer/DataStructureTabView.vue'
import TabularTabView from '../components/ResourceExplorer/TabularTabView.vue'
import type { TabularProfile } from '../components/TabularExplorer/types'
import MarkdownViewer from '../components/MarkdownViewer.vue'
import OpenApiViewer from '../components/OpenApiViewer/OpenApiViewer.vue'
import { isResourceProducerCertified } from './organizations'
import type { TabularErrorType } from './previewErrors'
import { detectOgcService, exceedsAnalysisSizeLimit, getParsingErrorMessage, getParsingErrorStep, getParsingFinishedAt, hasDocumentedApi, hasFormat, isImagePreviewFormat, isLinkResource, isPmtilesSourceFormat, isServiceOrLink, whyNoTable } from './resources'
import type { Dataset, DatasetV2 } from '../types/datasets'
import type { Resource } from '../types/resources'

// The tabs of a resource, in the order they are shown.
export const RESOURCE_TAB_KEYS = ['map', 'preview', 'data', 'data-structure', 'description', 'metadata', 'downloads', 'api'] as const
export type ResourceTabKey = typeof RESOURCE_TAB_KEYS[number]

/**
 * - `content`: the tab shows something (the map, the PDF, the table, the API…).
 * - `error`: something was expected but failed (file too large, unreachable…): the tab explains it.
 * - `unsupported`: nothing can be expected for this resource (a GPKG never has a table): the tab
 *   explains it too, but the resource never opens on it.
 */
export type TabStatus = 'content' | 'error' | 'unsupported'

/**
 * Each tab is filled by a source below: it reads what it needs on the resource and returns
 * what the tab shows, or null when it does not apply. When several sources fill the same
 * tab, the one showing something wins over an error, then the first in `SOURCES`.
 *
 * Each source says when it shows no tab (`return null`) next to the cases where it does:
 * before them when one condition rules the tab out, as the last `else` when the cases
 * are a chain.
 */

// Carte

const pmtiles: TabSource = (resource, context) => {
  const generatedUrl = resource.extras['analysis:parsing:pmtiles_url'] as string | undefined
  const exportFailed = getParsingErrorStep(resource) === 'pmtiles_export'
  // Hydra can hit the size limit during download or decompression, before map generation.
  const sourceTooLarge = isPmtilesSourceFormat(resource.format) && exceedsAnalysisSizeLimit(resource)

  if (generatedUrl) {
    // Hydra generated the map from the file (a GeoJSON, a CSV with coordinates…).
    return {
      tab: 'map',
      status: 'content',
      render: view(Pmtiles, { resource, dataset: context.dataset, url: generatedUrl, updatedAt: getParsingFinishedAt(resource) }),
    }
  }
  else if (hasFormat(resource, 'pmtiles')) {
    // The file is a map itself.
    return {
      tab: 'map',
      status: 'content',
      render: view(Pmtiles, { resource, dataset: context.dataset, url: resource.url, updatedAt: resource.last_modified }),
    }
  }
  else if (exportFailed || sourceTooLarge) {
    return {
      tab: 'map',
      status: 'error',
      render: view(PreviewError, { resource, errorType: 'map_generation', detail: getParsingErrorMessage(resource) ?? undefined }),
    }
  }
  else {
    // No map from this file, and hydra did not try to build one.
    return null
  }
}

const wms: TabSource = (resource) => {
  if (detectOgcService(resource) !== 'wms') {
    return null
  }

  // The map loads the service itself, and shows its own error when it does not answer.
  return {
    tab: 'map',
    status: 'content',
    render: view(MapContainer, { resource }),
  }
}

// Aperçu: the file itself, shown as what it is.

const link: TabSource = (resource) => {
  if (!isLinkResource(resource)) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(UrlPreview, { resource }),
  }
}

const json: TabSource = (resource) => {
  if (!hasFormat(resource, 'json')) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(JsonPreview, { resource }),
  }
}

const pdf: TabSource = (resource) => {
  if (!hasFormat(resource, 'pdf')) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(PdfTabView, { resource }),
  }
}

const xml: TabSource = (resource) => {
  if (!hasFormat(resource, 'xml')) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(XmlPreview, { resource }),
  }
}

const image: TabSource = (resource) => {
  if (!isImagePreviewFormat(resource.format)) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(ImagePreview, { resource }),
  }
}

const datafair: TabSource = (resource, context) => {
  const embed = resource.extras['datafairEmbed']

  // Only certified producers may embed a third-party page.
  if (!embed || !isResourceProducerCertified(resource, context.dataset)) {
    return null
  }

  const origin = resource.extras['datafairOrigin'] || context.dataset.extras['datafairOrigin']
  const datasetId = resource.extras['datafairDatasetId'] || context.dataset.extras['datafairDatasetId']

  // The embed needs to know which Data Fair instance and which of its datasets to show.
  if (!origin || !datasetId) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(DatafairPreview, { src: `${origin}/embed/dataset/${datasetId}/${embed}` }),
  }
}

const openapi: TabSource = (resource, context) => {
  if (!hasDocumentedApi(resource, context.dataset)) {
    return null
  }

  return {
    tab: 'preview',
    status: 'content',
    render: view(OpenApiViewer, { url: resource.extras['apidocUrl'] as string }),
  }
}

// Données: the table hydra built from the file.

const table: TabSource = (resource, context) => {
  // Without a tabular API, the site shows no table and no API: there is nothing to explain.
  if (!context.tabularApiUrl) {
    return null
  }

  const noTableReason = whyNoTable(resource, context)

  // Saying that a link or a service has no table would be misleading.
  if (noTableReason && isServiceOrLink(resource, context.dataset)) {
    return null
  }

  // Otherwise always a tab: without a table, it says why. `getResourceTabs` still drops it
  // when the Aperçu or the map already shows the file.
  if (noTableReason) {
    return {
      tab: 'data',
      status: tableStatus(noTableReason),
      render: view(PreviewError, { resource, errorType: noTableReason }),
    }
  }
  else if (context.layout === 'explorer') {
    return {
      tab: 'data',
      status: 'content',
      render: view(TabularTabView, {
        'resource': resource,
        'globalSearch': context.globalSearch ?? '',
        'onUpdate:globalSearch': context.onGlobalSearchUpdate,
      }),
    }
  }
  else {
    return {
      tab: 'data',
      status: 'content',
      render: view(AccordionTable, { resource }),
    }
  }
}

// The other tabs

const dataStructure: TabSource = (resource, context) => {
  // No table, no structure to describe.
  if (whyNoTable(resource, context)) {
    return null
  }

  return {
    tab: 'data-structure',
    status: 'content',
    render: context.layout === 'explorer'
      ? view(DataStructureTabView, { resource })
      : view(DataStructure, { resource }),
  }
}

const description: TabSource = (resource) => {
  if (!resource.description) {
    return null
  }

  return {
    tab: 'description',
    status: 'content',
    render: view(MarkdownViewer, { content: resource.description, idPrefix: resource.id, size: 'sm' }),
  }
}

const metadata: TabSource = (resource, { profile }) => {
  // Always a tab.

  return {
    tab: 'metadata',
    status: 'content',
    render: view(Metadata, { resource, encoding: profile?.encoding, separator: profile?.separator }),
  }
}

const downloads: TabSource = (resource, context) => {
  // The explorer shows the downloads in its header.
  if (context.layout !== 'accordion') {
    return null
  }

  return {
    tab: 'downloads',
    status: 'content',
    render: view(Downloads, { resource, dataset: context.dataset }),
  }
}

const api: TabSource = (resource, context) => {
  // Without a tabular API, the site shows no table and no API: there is nothing to explain.
  if (!context.tabularApiUrl) {
    return null
  }

  const noTableReason = whyNoTable(resource, context)

  // Saying that the API of a link or of a service is unavailable would be misleading.
  if (noTableReason && isServiceOrLink(resource, context.dataset)) {
    return null
  }

  // A format that can never have a table never has an API either: the Données tab already
  // says so, or the Aperçu or the map show the file instead. Saying it twice adds nothing.
  if (noTableReason === 'unsupported_format') {
    return null
  }

  // With a table, the tab documents its API; without one, it says why.
  return {
    tab: 'api',
    status: tableStatus(noTableReason),
    render: view(ApiTabView, { resource, errorType: noTableReason ?? undefined }),
  }
}

const SOURCES: TabSource[] = [
  pmtiles,
  wms,
  link,
  json,
  pdf,
  xml,
  image,
  datafair,
  openapi,
  table,
  dataStructure,
  description,
  metadata,
  downloads,
  api,
]

// The tabs that show the content itself, as opposed to information about it.
const CONTENT_TABS: ResourceTabKey[] = ['map', 'preview', 'data']
const STATUS_ORDER: Record<TabStatus, number> = { content: 0, error: 1, unsupported: 2 }

export function getResourceTabs(resource: Resource, context: ResourceTabsContext): { tabs: ResourceTab[], defaultTab: ResourceTabKey } {
  // The best source of each tab: something to show wins over an error, then the first in `SOURCES`.
  const best = new Map<ResourceTabKey, TabSourceMatch>()
  for (const source of SOURCES) {
    const match = source(resource, context)
    if (!match) {
      continue
    }
    const current = best.get(match.tab)
    if (!current || STATUS_ORDER[match.status] < STATUS_ORDER[current.status]) {
      best.set(match.tab, match)
    }
  }

  // The file already shows as what it is (a PDF, an image…): a Données tab only explaining
  // why it has no table adds nothing.
  if (best.has('preview') && best.get('data')?.status !== 'content') {
    best.delete('data')
  }
  // Next to a map, only a format that can never have a table loses its Données tab: a CSV
  // with a map still says why its table failed, since a table was expected.
  if (best.has('map') && best.get('data')?.status === 'unsupported') {
    best.delete('data')
  }

  const tabs: ResourceTab[] = []
  for (const key of RESOURCE_TAB_KEYS) {
    const match = best.get(key)
    if (match) {
      tabs.push({ key, status: match.status, render: match.render })
    }
  }

  // Among the content tabs, the one showing something comes first. The sort is stable: the
  // map stays first otherwise.
  const contents = tabs
    .filter(tab => CONTENT_TABS.includes(tab.key))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
  const others = tabs.filter(tab => !CONTENT_TABS.includes(tab.key))
  const ordered = [...contents, ...others]

  // Metadata is always there, so there always is a tab to open on.
  const defaultTab = ordered.find(tab => tab.status !== 'unsupported')?.key ?? 'metadata'
  return { tabs: ordered, defaultTab }
}

// Technical details

export type TabRender = {
  component: Component
  props: Record<string, unknown>
}

export type ResourceTab = {
  key: ResourceTabKey
  status: TabStatus
  render: TabRender
}

export type ResourceTabsContext = {
  dataset: Dataset | DatasetV2
  tabularApiUrl?: string | null
  tabularAllowRemote?: boolean
  // The accordion of the dataset page, or the explorer (inline or fullscreen): they show
  // a different table, data structure and downloads. How the views fit in either (size,
  // margins, the producer's buttons) is theirs to decide, see `useResourceViewFrame`.
  layout: 'accordion' | 'explorer'
  profile?: TabularProfile
  // The explorer keeps the table search across tabs.
  globalSearch?: string
  onGlobalSearchUpdate?: (value: string) => void
}

type TabSourceMatch = { tab: ResourceTabKey, status: TabStatus, render: TabRender }
type TabSource = (resource: Resource, context: ResourceTabsContext) => TabSourceMatch | null

// Heavy previews (maplibre, pdf.js…): only downloaded when their tab shows.
const Pmtiles = defineAsyncComponent(() => import('../components/ResourceAccordion/Pmtiles.client.vue'))
const MapContainer = defineAsyncComponent(() => import('../components/ResourceAccordion/MapContainer.client.vue'))
const JsonPreview = defineAsyncComponent(() => import('../components/ResourceAccordion/JsonPreview.client.vue'))
const XmlPreview = defineAsyncComponent(() => import('../components/ResourceAccordion/XmlPreview.client.vue'))
const ImagePreview = defineAsyncComponent(() => import('../components/ResourceAccordion/ImagePreview.client.vue'))
const DatafairPreview = defineAsyncComponent(() => import('../components/ResourceAccordion/Datafair.client.vue'))

// A format that can never have a table is only explained, never opened on.
function tableStatus(noTableReason: TabularErrorType | null): TabStatus {
  if (!noTableReason) {
    return 'content'
  }
  else if (noTableReason === 'unsupported_format') {
    return 'unsupported'
  }
  else {
    return 'error'
  }
}

// The props `<component :is="component" v-bind="props" />` accepts.
type PropsOf<C> = C extends new (...args: never[]) => { $props: infer P } ? P : never

// Checks the props against the component they are passed to.
function view<C extends Component>(component: C, props: PropsOf<C>): TabRender {
  return { component, props: props as Record<string, unknown> }
}
