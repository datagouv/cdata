// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, type Ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useRouteQuerySegment } from '~/datagouv-components/src/composables/useRouteQuerySegment'

async function setup(fullPath: string, name = 'organization') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: {} }],
  })
  await router.push(fullPath)
  let organization!: Ref<string | undefined>
  mount(defineComponent({
    setup() {
      organization = useRouteQuerySegment(name)
      return () => null
    },
  }), { global: { plugins: [router] } })
  return { router, organization }
}

describe('useRouteQuerySegment', () => {
  it('reads an organization id', async () => {
    const { organization } = await setup('/datasets/search?organization=534fff75a3a7292c64a77de4')
    expect(organization.value).toBe('534fff75a3a7292c64a77de4')
  })

  it.each(['fr:region:11', 'fr:commune:75056@1942-01-01'])('reads the zone id %s, whose `:` and `@` stay in the segment', async (id) => {
    const { organization: geozone } = await setup(`/datasets/search?geozone=${encodeURIComponent(id)}`, 'geozone')
    expect(geozone.value).toBe(id)
  })

  it('reads a key without a value as absent', async () => {
    const { organization } = await setup('/datasets/search?organization')
    expect(organization.value).toBeUndefined()
  })

  it.each([
    '../../2/datasets/abc/extras',
    // udata decodes it once more before routing.
    'abc%2Fextras',
    '..',
    // ufo ends the API path at a line break.
    '\nabc',
  ])('reads %j, which leaves its segment, as absent', async (value) => {
    const { organization } = await setup(`/datasets/search?organization=${encodeURIComponent(value)}`)
    expect(organization.value).toBeUndefined()
  })

  it('reads a repeated key as absent', async () => {
    const { organization } = await setup('/datasets/search?organization=abc&organization=def')
    expect(organization.value).toBeUndefined()
  })

  it('reads a missing key as absent', async () => {
    const { organization } = await setup('/datasets/search')
    expect(organization.value).toBeUndefined()
  })

  it('writes the selected id to the query', async () => {
    const { router, organization } = await setup('/datasets/search')
    organization.value = '534fff75a3a7292c64a77de4'
    await vi.waitFor(() => expect(router.currentRoute.value.query.organization).toBe('534fff75a3a7292c64a77de4'))

    organization.value = undefined
    await vi.waitFor(() => expect(router.currentRoute.value.query).not.toHaveProperty('organization'))
  })

  it('clears a value read as absent that a link brought in', async () => {
    const { router, organization } = await setup('/datasets/search')
    await router.push('/datasets/search?organization=abc%252Fextras')
    expect(organization.value).toBeUndefined()

    organization.value = undefined
    await vi.waitFor(() => expect(router.currentRoute.value.query).not.toHaveProperty('organization'))
  })
})
