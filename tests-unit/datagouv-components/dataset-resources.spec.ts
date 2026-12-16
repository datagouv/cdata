// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { createApp, ref, toValue } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { configKey, type PluginConfig } from '~/datagouv-components/src/config'
import { useDatasetResources } from '~/datagouv-components/src/composables/useDatasetResources'
import type { UseFetchFunction } from '~/datagouv-components/src/functions/api.types'
import type { DatasetV2 } from '~/datagouv-components/src/types/datasets'

const dataset = { id: 'abc', resources: { total: 1 } } as DatasetV2

// Opens the dataset's resources at `fullPath` and returns the URLs fetched along the way.
async function fetchedUrls(fullPath: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: {} }],
  })
  await router.push(fullPath)
  const urls: string[] = []
  const customUseFetch = (async (url: unknown) => {
    urls.push(String(toValue(url)))
    return { data: ref(null), execute: async () => {} }
  }) as unknown as UseFetchFunction
  const app = createApp({})
  app.use(router)
  app.provide(configKey, { customUseFetch } as PluginConfig)
  await app.runWithContext(() => useDatasetResources(dataset))
  return urls
}

describe('useDatasetResources', () => {
  it('fetches the resource that resource_id points at', async () => {
    expect(await fetchedUrls('/datasets/abc?resource_id=r1')).toContain('/api/1/datasets/abc/resources/r1/')
  })

  it.each([
    '../../2/datasets/abc/extras',
    // udata decodes it once more before routing.
    'r1%2F..%2F..%2Fextras',
  ])('fetches nothing from a resource_id that leaves its segment (%j)', async (resourceId) => {
    const urls = await fetchedUrls(`/datasets/abc?resource_id=${encodeURIComponent(resourceId)}`)
    expect(urls.filter(url => url.startsWith('/api/1/'))).toEqual([])
  })
})
