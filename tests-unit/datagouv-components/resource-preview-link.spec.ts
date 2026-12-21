// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { h, Suspense } from 'vue'
import { expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import ResourceExplorerViewer from '~/datagouv-components/src/components/ResourceExplorer/ResourceExplorerViewer.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { Dataset } from '~/datagouv-components/src/types/datasets'
import type { Resource } from '~/datagouv-components/src/types/resources'

vi.mock('~/datagouv-components/src/components/ResourceAccordion/MapContainer.client.vue', () => ({
  __esModule: true,
  default: { template: '<div />' },
}))

test('shared WMS preview links still open the preview next to the map', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] })
  await router.push('/?tab=data')
  const resource = {
    format: 'url', filetype: 'remote', url: 'https://example.org/?SERVICE=WMS&REQUEST=GetCapabilities', extras: {},
  } as Resource
  const wrapper = mount({
    render: () => h(Suspense, {}, {
      default: () => h(ResourceExplorerViewer, {
        resource,
        dataset: {} as Dataset,
        resourceTo: () => '/',
        pagination: { groups: [], loadingType: null, loadMore: async () => {} },
      }),
    }),
  }, {
    global: {
      plugins: [router],
      provide: { [configKey as symbol]: {} },
      stubs: { ResourceViewerHeader: { inheritAttrs: false, template: '<div />' } },
    },
  })
  await flushPromises()
  expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('Aperçu')
  wrapper.unmount()
})
