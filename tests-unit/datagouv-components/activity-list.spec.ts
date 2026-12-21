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

it('links each edit on a profile and counts all kinds of activity', async () => {
  const wrapper = await profile(vi.fn().mockResolvedValue(page(1, ['4', '3'], 4)))
  expect(wrapper.findAll('a[href="/fr/datasets/population/"]').map(link => link.text())).toEqual(['Population', 'Population'])
  expect(wrapper.text()).toContain('2 activités sur 4')
})
