// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter, type RouteLocationRaw } from 'vue-router'
import OrganizationIdentity from '~/datagouv-components/src/components/OrganizationIdentity.vue'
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

function linkHrefs(organizationUrl?: RouteLocationRaw) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:path(.*)*', component: { template: '<div />' } },
      { name: 'organization_detail', path: '/organizations/:oid', component: { template: '<div />' } },
    ],
  })
  return mount(OrganizationIdentity, {
    props: { organization, organizationUrl },
    global: {
      plugins: [router],
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  }).findAll('a').map(link => link.attributes('href'))
}

describe('the links of an OrganizationIdentity', () => {
  it('go to the organization page on data.gouv.fr by default', () => {
    expect(linkHrefs()).toEqual([
      'https://www.data.gouv.fr/organizations/insee/',
      'https://www.data.gouv.fr/organizations/insee/',
    ])
  })

  it('go to the URL given by the caller', () => {
    expect(linkHrefs({ name: 'organization_detail', params: { oid: 'insee' } })).toEqual([
      '/organizations/insee',
      '/organizations/insee',
    ])
  })
})
