// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import Preview from '~/datagouv-components/src/components/ResourceAccordion/Preview.vue'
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

async function renderedText(resource: Resource) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }] })
  const wrapper = mount(Preview, { props: { resource }, global: { plugins: [router], provide: { [configKey as symbol]: config } } })
  await flushPromises()
  return wrapper.text()
}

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
