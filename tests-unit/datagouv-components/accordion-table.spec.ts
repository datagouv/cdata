// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import Preview from '~/datagouv-components/src/components/ResourceAccordion/Preview.vue'
import ResourceAccordion from '~/datagouv-components/src/components/ResourceAccordion/ResourceAccordion.vue'
import { TABULAR_API_DOC_URL } from '~/datagouv-components/src/functions/tabularApi'
import type { Dataset } from '~/datagouv-components/src/types/datasets'
import { configKey, type ResolvedPluginConfig } from '~/datagouv-components/src/config'
import type { Resource } from '~/datagouv-components/src/types/resources'

vi.mock('~/datagouv-components/src/functions/tabularApi', async (importOriginal) => {
  const original = await importOriginal<typeof import('~/datagouv-components/src/functions/tabularApi')>()
  return { ...original, getData: vi.fn(() => Promise.reject(new Error('timeout'))) }
})

const config = { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test', tabularApiUrl: 'https://tabular-api.data.gouv.fr', tabularAllowRemote: true } as unknown as ResolvedPluginConfig

// A CSV hydra parsed, whose later check failed: its table and its API are still there.
function csvWithStaleError(analysisError: string): Resource {
  return {
    id: 'res-1',
    title: 'data.csv',
    format: 'csv',
    filetype: 'file',
    url: 'https://static.data.gouv.fr/data.csv',
    extras: { 'analysis:parsing:parsing_table': 'abc', 'analysis:error': analysisError, 'check:status': 200 },
  } as unknown as Resource
}

function mountOptions() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }] })
  return { plugins: [router], provide: { [configKey as symbol]: config } }
}

async function renderedText(resource: Resource) {
  const wrapper = mount(Preview, { props: { resource }, global: mountOptions() })
  await flushPromises()
  return wrapper.text()
}

it('explains an unsupported format in Données only, after opening on the description', async () => {
  const resource = {
    id: 'res-1', title: 'communes.gpkg', description: 'Contours des communes', format: 'gpkg', filetype: 'file',
    url: 'https://static.data.gouv.fr/communes.gpkg', extras: {}, metrics: { views: 1 }, last_modified: '2026-01-01',
  } as Resource
  const wrapper = mount(ResourceAccordion, {
    props: { resource, dataset: { id: 'dataset' } as Dataset, expandedOnMount: true },
    global: { ...mountOptions(), stubs: { ClientOnly: true, SchemaBadge: true } },
  })
  await flushPromises()
  expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('Description')
  // The API tab would only repeat the same explanation.
  expect(wrapper.findAll('[role="tab"]').map(tab => tab.text())).not.toContain('API')
  const tab = wrapper.findAll('[role="tab"]').find(tab => tab.text() === 'Données')!
  await tab.trigger('click')
  await flushPromises()
  expect(tab.attributes('aria-selected')).toBe('true')
  expect(wrapper.text()).toContain('Le format GPKG n\'est pas pris en charge.')
  expect(wrapper.get(`a[href="${TABULAR_API_DOC_URL}"]`).text()).toBe('Voir les formats et tailles supportés')
  wrapper.unmount()
})

describe('the accordion table, when its rows fail to load', () => {
  it.each([
    ['a download error', 'Cannot connect to host'],
    ['the download size cap', 'File too large to download'],
  ])('says the preview failed to load, not that the API was never built (%s)', async (_, analysisError) => {
    const text = await renderedText(csvWithStaleError(analysisError))
    expect(text).toContain('Aperçu indisponible.')
    expect(text).not.toContain('l\'API n\'ont pas pu être générés')
    expect(text).toContain('L\'aperçu de ce fichier n\'a pas pu être chargé.')
  })
})
