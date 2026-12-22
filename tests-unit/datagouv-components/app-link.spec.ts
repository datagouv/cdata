// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppLink from '~/datagouv-components/src/components/AppLink.vue'
import { configKey } from '~/datagouv-components/src/config'

// Without an `appLink` component in the config, as in udata-front-kit.
function render(props: { to: string, external?: boolean }) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }] })
  return mount(AppLink, {
    props,
    slots: { default: 'Lien' },
    global: {
      plugins: [router],
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('an external AppLink', () => {
  it('keeps a URL that is not http as is', () => {
    expect(render({ to: 'ftp://files.example.com/data.csv', external: true }).get('a').attributes('href')).toBe('ftp://files.example.com/data.csv')
  })
})
