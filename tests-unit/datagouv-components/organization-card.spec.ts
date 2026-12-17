// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter, type RouteLocationRaw } from 'vue-router'
import OrganizationCard from '~/datagouv-components/src/components/OrganizationCard.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { OrganizationReference } from '~/datagouv-components/src/types/organizations'

const organization: OrganizationReference = {
  class: 'Organization',
  id: '534fff75a3a7292c64a77de4',
  name: 'Insee',
  acronym: null,
  slug: 'insee',
  uri: 'http://api.test/api/1/organizations/insee/',
  page: 'https://www.data.gouv.fr/organizations/insee/',
  logo: '',
  logo_thumbnail: '',
  badges: [],
  permissions: { delete: false, edit: false, harvest: false, members: false, private: false },
}

function mountCard(props: { organizationUrl?: RouteLocationRaw, titleTag?: 'h2' | 'p' } = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:path(.*)*', component: { template: '<div />' } },
      { name: 'organization_detail', path: '/organizations/:oid', component: { template: '<div />' } },
    ],
  })
  return mount(OrganizationCard, {
    props: { organization, ...props },
    global: {
      plugins: [router],
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

function cardHref(organizationUrl?: RouteLocationRaw) {
  return mountCard({ organizationUrl }).get('[data-card-link]').attributes('href')
}

describe('the link of an OrganizationCard', () => {
  it('goes to the organization page on data.gouv.fr by default', () => {
    expect(cardHref()).toBe('https://www.data.gouv.fr/organizations/insee/')
  })

  it('goes to the URL given by the caller', () => {
    expect(cardHref({ name: 'organization_detail', params: { oid: 'insee' } })).toBe('/organizations/insee')
  })
})

describe('the title of an OrganizationCard', () => {
  it('is an h3 by default', () => {
    expect(mountCard().get('h3').text()).toContain('Insee')
  })

  it('uses the tag given by the caller', () => {
    const wrapper = mountCard({ titleTag: 'p' })
    expect(wrapper.find('h3').exists()).toBe(false)
    expect(wrapper.get('p').text()).toContain('Insee')
  })
})
