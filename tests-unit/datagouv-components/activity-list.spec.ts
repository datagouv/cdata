// @vitest-environment happy-dom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { h, Suspense } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import UserActivityList from '~/datagouv-components/src/components/ActivityList/UserActivityList.vue'
import { configKey } from '~/datagouv-components/src/config'

enableAutoUnmount(afterEach)

function page(number: number, ids: Array<string>, total: number) {
  return {
    page: number,
    total,
    page_size: 2,
    next_page: number * 2 < total ? `?page=${number + 1}` : null,
    data: ids.map(id => ({
      id,
      key: 'dataset:updated',
      actor: { class: 'User', id: 'user', slug: 'jeanne', first_name: 'Jeanne', last_name: 'Martin' },
      related_to: 'Population',
      related_to_id: 'population',
      related_to_url: '/datasets/population/',
      related_to_kind: 'Dataset',
      created_at: `2025-11-18T10:0${id}:00Z`,
      extras: {},
    })),
  }
}

async function profile(fetch: ReturnType<typeof vi.fn>) {
  const wrapper = mount({
    render: () => h(Suspense, null, { default: () => h(UserActivityList, { user: 'user' }) }),
  }, {
    global: {
      provide: { [configKey]: { $fetch: fetch } },
      plugins: [createRouter({ history: createMemoryHistory(), routes: [] })],
    },
  })
  await flushPromises()
  return wrapper
}

it('distinguishes granted and withdrawn permissions on a profile', async () => {
  const response = page(1, ['4'], 1)
  const data = [{
    ...response.data[0],
    key: 'user:permissions',
    related_to: 'Alice Martin',
    extras: {
      added: [{ permission: 'dataset:update', scope: 'organization:123' }],
      removed: [{ role: 'moderator', scope: 'platform' }],
    },
  }]
  const wrapper = await profile(vi.fn().mockResolvedValue({ ...response, data }))
  expect(wrapper.text()).toMatch(/a modifié les droits de\s+Alice Martin/)
  expect(wrapper.get('dl').text()).toContain('dataset:update · organization:123')
  expect(wrapper.get('dl').text()).toContain('moderator · platform')
})

it('names both the resource and its dataset on a profile', async () => {
  const response = page(1, ['4', '3'], 2)
  const data = response.data.map(activity => ({
    ...activity,
    key: 'dataset:resource:updated',
    extras: { resource_id: activity.id, resource_title: `Population-${activity.id}.csv` },
  }))
  const wrapper = await profile(vi.fn().mockResolvedValue({ ...response, data }))
  expect(wrapper.get('a[href="/fr/datasets/population/?resource_id=4"]').text()).toBe('Population-4.csv')
  expect(wrapper.get('a[href="/fr/datasets/population/?resource_id=3"]').text()).toBe('Population-3.csv')
})

it('keeps archive and file changes under the generic profile sentences', async () => {
  const response = page(1, ['4', '3'], 2)
  const data = [
    { ...response.data[0], changes: ['archived'] },
    { ...response.data[1], key: 'dataset:resource:updated', extras: { resource_id: 'csv' }, changes: ['checksum', 'filesize'] },
  ]
  const wrapper = await profile(vi.fn().mockResolvedValue({ ...response, data }))
  expect(wrapper.text()).toContain('Archivage')
  expect(wrapper.text()).toContain('Somme de contrôle, Taille du fichier')
})

it('links each edit on a profile and counts all kinds of activity', async () => {
  const wrapper = await profile(vi.fn().mockResolvedValue(page(1, ['4', '3'], 4)))
  expect(wrapper.findAll('a[href="/fr/datasets/population/"]').map(link => link.text())).toEqual(['Population', 'Population'])
  expect(wrapper.text()).toContain('2 activités sur 4')
})

it('skips overlapping edits and follows the last page even when some entries are unavailable', async () => {
  const wrapper = await profile(vi.fn()
    .mockResolvedValueOnce(page(1, ['4', '3'], 4))
    .mockResolvedValueOnce(page(2, ['3', '2'], 5))
    .mockResolvedValueOnce(page(3, ['1'], 5)))
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.text().match(/Population/g)).toHaveLength(3)
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.text().match(/Population/g)).toHaveLength(4)
  expect(wrapper.text()).not.toContain('Afficher plus')
})

it('shows the empty state when all entries are inaccessible', async () => {
  const wrapper = await profile(vi.fn().mockResolvedValue(page(1, [], 1)))
  expect(wrapper.text()).toContain('Il n\'y a pas encore d\'activité')
  expect(wrapper.text()).not.toContain('Afficher plus')
})

it('uses the singular when only one activity is accessible on the first page', async () => {
  const wrapper = await profile(vi.fn().mockResolvedValue(page(1, ['4'], 4)))
  expect(wrapper.text()).toContain('1 activité sur 3')
})

it('keeps the previous page visible and retries a failed request', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(page(1, ['4', '3'], 4))
    .mockRejectedValueOnce(new Error('502'))
    .mockResolvedValueOnce(page(2, ['2'], 4))
  const wrapper = await profile(fetch)
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('Population')
  expect(wrapper.text()).toContain('Impossible de charger la suite')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).not.toContain('Impossible de charger la suite')
  expect(fetch.mock.calls.map(([, options]) => options.params.page)).toEqual([1, 2, 2])
  expect(wrapper.text()).not.toContain('Afficher plus')
  expect(wrapper.text()).toContain('3 activités')
})
