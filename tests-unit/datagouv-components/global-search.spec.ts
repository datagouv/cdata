// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref, Suspense } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GlobalSearch from '~/datagouv-components/src/components/Search/GlobalSearch.vue'
import { configKey, type PluginConfig } from '~/datagouv-components/src/config'
import type { UseFetchFunction } from '~/datagouv-components/src/functions/api.types'
import type { GlobalSearchConfig } from '~/datagouv-components/src/types/search'

// OrganizationSelect and GeozoneSelect fetch the object their id names with ofetch.
const { ofetchMock } = vi.hoisted(() => ({ ofetchMock: vi.fn() }))
vi.mock('ofetch', () => ({ ofetch: ofetchMock }))

const searchConfig: GlobalSearchConfig = [
  { class: 'datasets', key: 'datasets', name: 'Datasets', basicFilters: ['organization', 'geozone'] },
]

// Opens the search at `fullPath` and returns the API paths fetched by id along the way.
async function fetchedPaths(fullPath: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: {} }],
  })
  await router.push(fullPath)
  const customUseFetch = (async () => ({ data: ref(null), status: ref('idle'), execute: async () => {} })) as unknown as UseFetchFunction
  // GlobalSearch awaits its search in setup: it only renders under a Suspense.
  mount(defineComponent(() => () => h(Suspense, null, () => h(GlobalSearch, { config: searchConfig, autoFocus: false }))), {
    global: {
      plugins: [router],
      provide: { [configKey as symbol]: { apiBase: 'https://www.data.gouv.fr', customUseFetch } as PluginConfig },
    },
  })
  await flushPromises()
  return ofetchMock.mock.calls
    .map(call => String(call[0]))
    .filter(path => !path.includes('/suggest/'))
}

beforeEach(() => {
  ofetchMock.mockReset()
  ofetchMock.mockResolvedValue(null)
})

describe('GlobalSearch', () => {
  it('fetches the organization and the zone that the query names', async () => {
    expect(await fetchedPaths('/datasets/search?organization=534fff75a3a7292c64a77de4&geozone=fr%3Aregion%3A11'))
      .toEqual(expect.arrayContaining(['/api/1/organizations/534fff75a3a7292c64a77de4/', '/api/1/spatial/zone/fr:region:11/']))
  })

  it.each([
    ['organization', '../../2/datasets/abc/extras'],
    // udata decodes it once more before routing.
    ['organization', 'abc%2Fextras'],
    ['geozone', '../../../2/datasets/abc/extras'],
  ])('fetches nothing from a %s that leaves its segment (%j)', async (key, value) => {
    expect(await fetchedPaths(`/datasets/search?${key}=${encodeURIComponent(value)}`)).toEqual([])
  })
})
