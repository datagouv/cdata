// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import ApiTabView from '~/datagouv-components/src/components/ResourceAccordion/ApiTabView.vue'
import PreviewError from '~/datagouv-components/src/components/ResourceAccordion/PreviewError.vue'
import { configKey, type ResolvedPluginConfig } from '~/datagouv-components/src/config'
import type { Resource } from '~/datagouv-components/src/types/resources'

const config = { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test', tabularApiUrl: 'https://tabular-api.data.gouv.fr' } as unknown as ResolvedPluginConfig

const resource = {
  id: 'res-1',
  title: 'data.csv',
  format: 'csv',
  filetype: 'file',
  url: 'https://static.data.gouv.fr/data.csv',
  latest: 'https://www.data.gouv.fr/datasets/r/res-1',
  extras: { 'analysis:error': 'File too large to download' },
} as unknown as Resource

function mountOptions() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }] })
  return { plugins: [router], provide: { [configKey as symbol]: config } }
}

describe('ApiTabView errors', () => {
  it('lets a visitor ask for the API of a too large file', () => {
    const wrapper = mount(ApiTabView, { props: { resource, errorType: 'too_large' }, global: mountOptions() })
    expect(wrapper.text()).toContain('API indisponible.')
    expect(wrapper.text()).toContain('Demander l\'API de ce fichier')
  })

  it('offers no request for another error', () => {
    const wrapper = mount(ApiTabView, { props: { resource, errorType: 'unknown' }, global: mountOptions() })
    expect(wrapper.text()).not.toContain('Demander')
  })

  it('keeps asking for the preview outside the API tab', () => {
    const wrapper = mount(PreviewError, { props: { resource, errorType: 'too_large' }, global: mountOptions() })
    expect(wrapper.text()).toContain('Demander l\'aperçu de ce fichier')
  })
})
