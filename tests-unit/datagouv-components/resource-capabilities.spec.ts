import { createApp } from 'vue'
import { describe, expect, test } from 'vitest'
import { configKey, type ResolvedPluginConfig } from '~/datagouv-components/src/config'
import { getGeneratedFormats, getWfsExportFormats } from '~/datagouv-components/src/functions/resourceCapabilities'
import { useResourceTabs } from '~/datagouv-components/src/composables/useResourceTabs'
import { useResourceCapabilities } from '~/datagouv-components/src/composables/useResourceCapabilities'
import type { Dataset } from '~/datagouv-components/src/types/datasets'
import type { Resource } from '~/datagouv-components/src/types/resources'

const TABULAR_API_URL = 'https://tabular-api.data.gouv.fr'

test('generated formats expose the storage URL read from extras', () => {
  const resource = {
    id: 'abc',
    extras: {
      'analysis:parsing:parquet_url': 'https://storage.example.com/abc.parquet',
      'analysis:parsing:parquet_size': 1234,
    },
  }

  expect(getGeneratedFormats(resource, TABULAR_API_URL)).toEqual([
    { url: 'https://storage.example.com/abc.parquet', size: 1234, format: 'parquet' },
  ])
})

test('generated formats drop a `javascript:` URL smuggled through extras', () => {
  const resource = {
    id: 'abc',
    extras: {
      'analysis:parsing:parquet_url': 'javascript:alert(document.domain)',
      'analysis:parsing:parquet_size': 1234,
    },
  }

  // The owner-writable extra must never reach an href: the whole entry is dropped.
  expect(getGeneratedFormats(resource, TABULAR_API_URL)).toEqual([])
})

test('generated formats drop `data:` and protocol-relative URLs too', () => {
  const resource = {
    id: 'abc',
    extras: {
      'analysis:parsing:geojson_url': 'data:text/html,<script>alert(1)</script>',
      'analysis:parsing:pmtiles_url': '//evil.tld/x.pmtiles',
    },
  }

  expect(getGeneratedFormats(resource, TABULAR_API_URL)).toEqual([])
})

test('generated formats keep the safe json export next to a dropped malicious one', () => {
  const resource = {
    id: 'abc',
    extras: {
      'analysis:parsing:parquet_url': 'javascript:alert(1)',
      'analysis:parsing:parsing_table': 'abc',
    },
  }

  // The json export URL is built from platform config, not from extras, so it stays.
  expect(getGeneratedFormats(resource, TABULAR_API_URL)).toEqual([
    { url: `${TABULAR_API_URL}/api/resources/abc/data/json/`, size: undefined, format: 'json' },
  ])
})

test('WFS export drops formats when the resource URL is not http(s)', () => {
  const resource = {
    url: 'javascript:alert(document.domain)',
    extras: {
      'analysis:parsing:ogc_metadata': {
        format: 'wfs',
        version: '2.0.0',
        output_formats: ['application/json'],
        detected_layer: { name: 'my_layer', default_crs: 'EPSG:4326' },
      },
    },
  }

  expect(getWfsExportFormats(resource)).toEqual([])
})

test('WFS format download URLs generation', async () => {
  const resource = {
    url: 'https://example.com/wfs?service=WFS',
    extras: {
      'analysis:parsing:ogc_metadata': {
        format: 'wfs',
        version: '2.0.0',
        output_formats: ['application/json', 'SHAPE-ZIP'],
        detected_layer: { name: 'my_layer', default_crs: 'EPSG:4326' },
      },
    },
  }

  const wfsFormats = getWfsExportFormats(resource)

  expect(wfsFormats).toEqual([
    {
      url: `https://example.com/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=my_layer&OUTPUTFORMAT=${encodeURIComponent('application/json')}&SRSNAME=${encodeURIComponent('EPSG:4326')}`,
      format: 'json',
    },
    {
      url: `https://example.com/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=my_layer&OUTPUTFORMAT=SHAPE-ZIP&SRSNAME=${encodeURIComponent('EPSG:4326')}`,
      format: 'shp',
    },
  ])
})

test('WFS format download URLs generation with version 1.0.0', async () => {
  const resource = {
    url: 'https://example.com/wfs?service=WFS',
    extras: {
      'analysis:parsing:ogc_metadata': {
        format: 'wfs',
        version: '1.1.0',
        output_formats: ['application/json', 'SHAPE-ZIP'],
        detected_layer: { name: 'my_layer', default_crs: 'EPSG:4326' },
      },
    },
  }

  const wfsFormats = getWfsExportFormats(resource)

  expect(wfsFormats).toEqual([
    {
      url: `https://example.com/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=1.1.0&TYPENAME=my_layer&OUTPUTFORMAT=${encodeURIComponent('application/json')}&SRSNAME=${encodeURIComponent('EPSG:4326')}`,
      format: 'json',
    },
    {
      url: `https://example.com/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=1.1.0&TYPENAME=my_layer&OUTPUTFORMAT=SHAPE-ZIP&SRSNAME=${encodeURIComponent('EPSG:4326')}`,
      format: 'shp',
    },
  ])
})

test('WFS format download URLs generation with no detected layer', async () => {
  const resource = {
    url: 'https://example.com/wfs?service=WFS',
    extras: {
      'analysis:parsing:ogc_metadata': {
        format: 'wfs',
        version: '1.1.0',
        output_formats: ['application/json', 'SHAPE-ZIP'],
      },
    },
  }

  const wfsFormats = getWfsExportFormats(resource)

  expect(wfsFormats).toEqual([])
})

test('WMS service don\'t expose WFS export formats', async () => {
  const resource = {
    url: 'https://example.com/wfs?service=WFS',
    extras: {
      'analysis:parsing:ogc_metadata': {
        format: 'wms',
        version: '1.1.0',
        output_formats: ['application/json', 'SHAPE-ZIP'],
        detected_layer: null,
      },
    },
  }

  const wfsFormats = getWfsExportFormats(resource)

  expect(wfsFormats).toEqual([])
})

test('WFS format download URLs generation with null default_crs', async () => {
  const resource = {
    url: 'https://example.com/wfs?service=WFS',
    extras: {
      'analysis:parsing:ogc_metadata': {
        format: 'wfs',
        version: '1.1.0',
        output_formats: ['application/json'],
        detected_layer: { name: 'my_layer', default_crs: null },
      },
    },
  }

  const wfsFormats = getWfsExportFormats(resource)

  expect(wfsFormats).toEqual([
    {
      url: `https://example.com/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=1.1.0&TYPENAME=my_layer&OUTPUTFORMAT=${encodeURIComponent('application/json')}`,
      format: 'json',
    },
  ])
})

// `useResourceCapabilities` relies on `useComponentsConfig` (Vue inject): run it
// inside an app context providing the plugin config, like the other
// datagouv-components specs.
function withConfig<T>(config: Partial<ResolvedPluginConfig>, callback: () => T): T {
  const app = createApp({})
  app.provide(configKey, config as ResolvedPluginConfig)
  return app.runWithContext(callback)
}

// No certified badge so datafair/openapi previews never kick in: the tab set is
// then driven only by format/extras, which is what these tests exercise.
const dataset = { organization: { badges: [] } } as unknown as Dataset

const EXPLORER = { layout: 'explorer' } as const

function resource(extras: Record<string, unknown>, format?: string, filetype = 'file'): Resource {
  return { id: 'res-1', format, filetype, url: '', extras } as unknown as Resource
}

function tabs(extras: Record<string, unknown>, format?: string, filetype?: string): Array<{ key: string, label: string }> {
  return withConfig({ tabularApiUrl: TABULAR_API_URL }, () => {
    const { tabs } = useResourceTabs(() => resource(extras, format, filetype), () => dataset, EXPLORER)
    return tabs.value.map(({ key, label }) => ({ key, label }))
  })
}

test.each([
  [undefined, 200],
  [TABULAR_API_URL, 404],
] as const)('keeps only stored downloads with API %s and source status %i', (tabularApiUrl, status) => {
  const file = resource({
    'analysis:parsing:parsing_table': 'abc',
    'analysis:parsing:parquet_url': 'https://storage.example.com/abc.parquet',
    'check:status': status,
  }, 'csv')
  withConfig({ tabularApiUrl }, () => {
    expect(useResourceCapabilities(file, dataset).generatedFormats.value.map(item => item.format)).toEqual(['parquet'])
  })
})

test('a link is explorable when it opens a WMS map', () => {
  const link = resource({}, 'url', 'remote')
  const wms = { ...link, url: 'https://example.org/?SERVICE=WMS&REQUEST=GetCapabilities' }
  withConfig({ tabularApiUrl: TABULAR_API_URL }, () => {
    expect(useResourceCapabilities(link, dataset).hasPreview.value).toBe(false)
    expect(useResourceCapabilities(wms, dataset).hasPreview.value).toBe(true)
  })
})

describe('useResourceTabs tabs', () => {
  test('labels the table tab Données and lists Structure des données before Description for a tabular file', () => {
    const result = tabs(
      { 'analysis:parsing:parsing_table': 'abc' },
      'csv',
      'file',
    )
    expect(result).toEqual([
      { key: 'data', label: 'Données' },
      { key: 'data-structure', label: 'Structure des données' },
      { key: 'metadata', label: 'Métadonnées' },
      { key: 'api', label: 'API' },
    ])
  })

  test('shows Description where one exists, between Structure des données and Métadonnées', () => {
    const result = withConfig({ tabularApiUrl: TABULAR_API_URL }, () => {
      const r = resource({ 'analysis:parsing:parsing_table': 'abc' }, 'csv')
      r.description = 'Un jeu de données'
      const { tabs } = useResourceTabs(() => r, () => dataset, EXPLORER)
      return tabs.value
    })
    expect(result.map(tab => tab.key)).toEqual(['data', 'data-structure', 'description', 'metadata', 'api'])
  })

  test('shows the Carte tab, without Données, for a pmtiles-export parsing failure with no other preview', () => {
    // `analysis:parsing:error` names the pmtiles_export step.
    const result = tabs({ 'analysis:parsing:error': 'pmtiles_export:GeoJSON to PMTiles conversion failed with exit code 110' }, 'geojson')
    expect(result).toEqual([
      { key: 'map', label: 'Carte' },
      { key: 'metadata', label: 'Métadonnées' },
      { key: 'api', label: 'API' },
    ])
  })

  test.each([
    ['geojson', 'File too large to download'],
    ['geojson.gz', 'Decompressed file too large'],
  ])('shows Carte without Données when %s exceeds the size limit', (format, error) => {
    const result = tabs({ 'analysis:error': error }, format)
    expect(result).toEqual([
      { key: 'map', label: 'Carte' },
      { key: 'metadata', label: 'Métadonnées' },
      { key: 'api', label: 'API' },
    ])
  })

  test('keeps the Données tab for a tabular-pipeline format even when nothing is parsed yet', () => {
    // A tabular-capable format (parquet) with no parsing table and no error: the
    // table just has not been analysed, so the Données tab stays as the landing tab.
    const result = tabs({}, 'parquet')
    expect(result).toEqual([
      { key: 'data', label: 'Données' },
      { key: 'metadata', label: 'Métadonnées' },
      { key: 'api', label: 'API' },
    ])
  })

  test('keeps the Aperçu tab for a link resource, which is meant to be visited', () => {
    const result = tabs({}, 'url')
    expect(result).toEqual([
      { key: 'preview', label: 'Aperçu' },
      { key: 'metadata', label: 'Métadonnées' },
    ])
  })

  test('has neither Données nor API tab for an OGC service', () => {
    expect(tabs({}, 'ogc:wms').map(tab => tab.key)).toEqual(['map', 'metadata'])
    expect(tabs({}, 'wfs').map(tab => tab.key)).toEqual(['metadata'])
  })

  test('has no API tab for a documented API, unless the file has a table', () => {
    const certified = { organization: { badges: [{ kind: 'certified' }, { kind: 'public-service' }] } } as unknown as Dataset
    const keys = (extras: Record<string, unknown>) => withConfig({ tabularApiUrl: TABULAR_API_URL }, () => {
      const r = resource({ apidocUrl: 'https://example.com/openapi.json', ...extras }, 'csv')
      return useResourceTabs(() => r, () => certified, EXPLORER).tabs.value.map(tab => tab.key)
    })
    expect(keys({})).toEqual(['preview', 'metadata'])
    expect(keys({ 'analysis:parsing:parsing_table': 'abc' })).toEqual(['preview', 'data', 'data-structure', 'metadata', 'api'])
  })

  test('shows the Datafair embed only when the resource or the dataset says where to embed it from', () => {
    const keys = (extras: Record<string, unknown>, datasetExtras: Dataset['extras'] = {}) => withConfig({ tabularApiUrl: TABULAR_API_URL }, () => {
      const certified = { organization: { badges: [{ kind: 'certified' }, { kind: 'public-service' }] }, extras: datasetExtras } as unknown as Dataset
      const r = resource({ 'datafairEmbed': 'table', 'analysis:parsing:parsing_table': 'abc', ...extras }, 'csv')
      return useResourceTabs(() => r, () => certified, EXPLORER).tabs.value.map(tab => tab.key)
    })
    const source = { datafairOrigin: 'https://koumoul.com/data-fair', datafairDatasetId: 'abc' }
    expect(keys({})).toEqual(['data', 'data-structure', 'metadata', 'api'])
    expect(keys(source)).toEqual(['preview', 'data', 'data-structure', 'metadata', 'api'])
    expect(keys({}, source)).toEqual(['preview', 'data', 'data-structure', 'metadata', 'api'])
  })

  test.each([
    [{ datafairEmbed: 'table' }, { src: 'https://example.org/embed/dataset/abc/table' }],
    [{ apidocUrl: 'https://example.org/doc.json' }, { url: 'https://example.org/doc.json' }],
  ] as const)('checks the actual producer before embedding %j', (extras, expected) => {
    const certified = {
      organization: { badges: [{ kind: 'certified' }, { kind: 'public-service' }] },
      extras: { datafairOrigin: 'https://example.org', datafairDatasetId: 'abc' },
    } as unknown as Dataset
    const file = resource(extras, 'csv')
    const preview = (r: Resource, parent: Dataset) => withConfig({}, () =>
      useResourceTabs(r, parent, { layout: 'accordion' }).tabs.value.find(tab => tab.key === 'preview')?.render.props,
    )
    expect(preview(file, certified)).toEqual(expected)
    expect(preview(file, dataset)).toBeUndefined()
    const communityFile = { ...file, organization: null }
    expect(preview(communityFile, certified)).toBeUndefined()
  })

  test('shows neither a table nor an API on a site without a tabular API', () => {
    // As udata-front-kit's hackathon, defis and logistique sites, whose `tabular_api_url` is empty.
    const keys = (extras: Record<string, unknown>, format: string) => withConfig({ tabularApiUrl: undefined }, () => {
      const r = resource(extras, format)
      return useResourceTabs(() => r, () => dataset, EXPLORER).tabs.value.map(tab => tab.key)
    })
    expect(keys({ 'analysis:parsing:parsing_table': 'abc' }, 'csv')).toEqual(['metadata'])
    expect(keys({}, 'pdf')).toEqual(['preview', 'metadata'])
  })

  test('keeps the Données and API tabs for a format with no preview', () => {
    for (const extras of [{}, { 'analysis:error': 'File too large to download' }, { 'check:available': false }]) {
      expect(tabs(extras, 'gpkg').map(tab => tab.key)).toEqual(['data', 'metadata', 'api'])
    }
  })

  test('keeps the Données tab for a tabular file too large or malformed', () => {
    expect(tabs({ 'analysis:error': 'File too large to download' }, 'csv').map(tab => tab.key)).toEqual(['data', 'metadata', 'api'])
    expect(tabs({ 'analysis:parsing:error': 'tabular:bad column' }, 'csv').map(tab => tab.key)).toEqual(['data', 'metadata', 'api'])
  })

  test('keeps the Aperçu tab for an unreachable file of a previewable format', () => {
    expect(tabs({ 'check:available': false }, 'pdf').map(tab => tab.key)).toEqual(['preview', 'metadata', 'api'])
  })

  test('keeps the data tab when a diagnosable error explains the missing preview', () => {
    const result = tabs({ 'check:available': false }, 'csv')
    expect(result.map(tab => tab.key)).toEqual(['data', 'metadata', 'api'])
  })

  test('shows the Carte tab first, then Données, when a map exists alongside a table', () => {
    const result = tabs(
      { 'analysis:parsing:pmtiles_url': 'https://data.gouv.fr/map.pmtiles', 'analysis:parsing:parsing_table': 'abc' },
      'csv',
    )
    expect(result.map(tab => tab.key)).toEqual(['map', 'data', 'data-structure', 'metadata', 'api'])
  })

  test('shows the Carte tab, without Données, for a working pmtiles file with no other preview', () => {
    const result = tabs({}, 'pmtiles')
    expect(result).toEqual([
      { key: 'map', label: 'Carte' },
      { key: 'metadata', label: 'Métadonnées' },
      { key: 'api', label: 'API' },
    ])
  })

  test('shows the data tab first when only the pmtiles export failed on a CSV with a working table', () => {
    const result = tabs(
      { 'analysis:parsing:parsing_table': 'abc', 'analysis:parsing:error': 'pmtiles_export:GeoJSON to PMTiles conversion failed with exit code 110' },
      'csv',
    )
    expect(result.map(tab => tab.key)).toEqual(['data', 'map', 'data-structure', 'metadata', 'api'])
  })
})

describe('useResourceTabs error types', () => {
  function errors(extras: Record<string, unknown>, format?: string, filetype?: string, config: Partial<ResolvedPluginConfig> = {}) {
    return withConfig({ tabularApiUrl: TABULAR_API_URL, ...config }, () => {
      const { tabs } = useResourceTabs(() => resource(extras, format, filetype), () => dataset, EXPLORER)
      const errorOf = (key: string) => tabs.value.find(tab => tab.key === key)?.render.props.errorType
      return { data: errorOf('data'), api: errorOf('api') }
    })
  }

  test('has no error when there is a table', () => {
    expect(errors({ 'analysis:parsing:parsing_table': 'abc' }, 'csv')).toEqual({ data: undefined, api: undefined })
  })

  test('blames an unsupported format whatever the analysis error', () => {
    for (const extras of [{}, { 'analysis:error': 'File too large to download' }, { 'check:available': false }]) {
      expect(errors(extras, 'gpkg')).toEqual({ data: 'unsupported_format', api: 'unsupported_format' })
    }
  })

  test('explains the missing API of a file with a preview', () => {
    expect(errors({}, 'pdf')).toEqual({ data: undefined, api: 'unsupported_format' })
  })

  test('explains the missing table of a tabular file rather than only showing its map', () => {
    const extras = { 'analysis:parsing:parsing_table': 'abc', 'analysis:parsing:error': 'pmtiles_export:timeout', 'check:status': 404 }
    expect(errors(extras, 'csv').data).toBe('unavailable')
    expect(tabs(extras, 'csv').map(tab => tab.key)).toEqual(['map', 'data', 'metadata', 'api'])
  })

  test.each([
    ['too_large', { 'analysis:error': 'File too large to download' }],
    ['malformed', { 'analysis:parsing:error': 'tabular:bad column' }],
    ['malformed', { 'analysis:parsing:error': 'csv_detective:error' }],
    ['malformed', { 'analysis:parsing:error': 'parquet_analysis:error' }],
    ['malformed', { 'analysis:parsing:error': 'scan_column_names:Column names cannot exceed 63 characters in Postgres' }],
    ['unavailable', { 'check:available': false }],
    ['unavailable', { 'analysis:parsing:parsing_table': 'abc', 'check:status': 404 }],
    ['unknown', { 'analysis:error': 'Some step exploded' }],
    ['not_analysed', {}],
  ])('is %s for a tabular file with %j', (type, extras) => {
    expect(errors(extras, 'csv')).toEqual({ data: type, api: type })
  })

  test.each([
    ['too_large', { 'analysis:error': 'File too large to download' }],
    ['too_large', { 'analysis:error': 'Decompressed file too large' }],
    ['unavailable', { 'check:available': false }],
    ['unknown', { 'analysis:error': 'Cannot connect to host' }],
  ])('gives an archive hydra may find a table in its actual cause: %s with %j', (type, extras) => {
    for (const format of ['zip', 'gz', 'csv.zip', 'txt.zip', 'tsv.zip']) {
      expect(errors(extras, format)).toEqual({ data: type, api: type })
    }
  })

  test.each([
    ['zip', { 'analysis:parsing:error': 'zip_extraction:error' }],
    ['csv', { 'analysis:parsing:error': 'parquet_export:error', 'analysis:parsing:parsing_table': 'abc' }],
    ['csv', { 'analysis:parsing:error': 'tables_index_insertion:error', 'analysis:parsing:parsing_table': 'abc' }],
  ])('does not blame the structure of a %s for a processing failure', (format, extras) => {
    expect(errors(extras, format)).toEqual({ data: 'unknown', api: 'unknown' })
  })

  test('tells what an archive needs only when nothing else explains its missing table', () => {
    expect(errors({}, 'zip')).toEqual({ data: 'unsupported_format', api: 'unsupported_format' })
  })

  test.each(['csv.gz', 'txt.gz', 'tsv.gz'])('is too_large for a %s table too large once decompressed', (format) => {
    expect(errors({ 'analysis:error': 'Decompressed file too large' }, format)).toEqual({ data: 'too_large', api: 'too_large' })
  })

  test('blames the external hosting only when remote files are not allowed', () => {
    const extras = { 'analysis:parsing:parsing_table': 'abc' }
    expect(errors(extras, 'csv', 'remote').api).toBe('remote')
    expect(errors(extras, 'csv', 'remote', { tabularAllowRemote: true }).api).toBeUndefined()
  })
})

describe('useResourceTabs defaultTabKey', () => {
  function defaultTab(extras: Record<string, unknown>, format?: string, description?: string) {
    return withConfig({ tabularApiUrl: TABULAR_API_URL }, () => {
      const r = resource(extras, format)
      if (description) r.description = description
      return useResourceTabs(() => r, () => dataset, EXPLORER).defaultTabKey.value
    })
  }

  test('is the first tab, even when it explains a failure', () => {
    expect(defaultTab({ 'analysis:parsing:parsing_table': 'abc' }, 'csv')).toBe('data')
    expect(defaultTab({ 'analysis:parsing:error': 'tabular:bad column' }, 'csv')).toBe('data')
    expect(defaultTab({}, 'pdf')).toBe('preview')
    expect(defaultTab({}, 'pmtiles')).toBe('map')
    expect(defaultTab({ 'analysis:error': 'File too large to download' }, 'geojson')).toBe('map')
  })

  test('opens an archive on the Données tab when it explains a failure', () => {
    expect(defaultTab({ 'analysis:error': 'File too large to download' }, 'zip')).toBe('data')
  })

  test('skips the Données tab of an unsupported format', () => {
    expect(defaultTab({}, 'gpkg')).toBe('metadata')
    expect(defaultTab({}, 'gpkg', 'Un jeu de données')).toBe('description')
  })
})
