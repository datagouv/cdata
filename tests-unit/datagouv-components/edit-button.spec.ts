// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import EditButton from '~/datagouv-components/src/components/ResourceAccordion/EditButton.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { CommunityResource, Resource } from '~/datagouv-components/src/types/resources'

function editHref(resource: Resource | CommunityResource) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }] })
  return mount(EditButton, {
    props: { datasetId: 'dataset-id', resource },
    global: {
      plugins: [router],
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  }).get('a').attributes('href')
}

describe('the edit button of a resource', () => {
  it('opens the files of the dataset', () => {
    expect(editHref({ id: 'resource-id' } as Resource)).toBe('/fr/admin/datasets/dataset-id/files/?resource_id=resource-id')
  })

  it('opens the community resources of the organization that owns it', () => {
    const resource = { id: 'resource-id', organization: { id: 'org-id' }, owner: null } as CommunityResource
    expect(editHref(resource)).toBe('/fr/admin/organizations/org-id/community-resources/?resource_id=resource-id')
  })

  it('opens the community resources of the user who owns it', () => {
    const resource = { id: 'resource-id', organization: null, owner: { id: 'user-id' } } as CommunityResource
    expect(editHref(resource)).toBe('/fr/admin/users/user-id/community-resources/?resource_id=resource-id')
  })

  // udata lets both be set, and the organization prevails.
  it('opens the community resources of the organization when a user owns it too', () => {
    const resource = { id: 'resource-id', organization: { id: 'org-id' }, owner: { id: 'user-id' } } as unknown as CommunityResource
    expect(editHref(resource)).toBe('/fr/admin/organizations/org-id/community-resources/?resource_id=resource-id')
  })

  // Purging an organization or a user nullifies the owner of its community resources:
  // only the site-wide page lists them.
  it('opens the community resources of the site when nobody owns it', () => {
    const resource = { id: 'resource-id', organization: null, owner: null } as unknown as CommunityResource
    expect(editHref(resource)).toBe('/fr/admin/site/community-resources/?resource_id=resource-id')
  })
})
