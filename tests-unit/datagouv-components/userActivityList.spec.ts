// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import UserActivityList from '~/datagouv-components/src/components/ActivityList/UserActivityList.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { Activity } from '~/datagouv-components/src/types/activity'

function mountWith(activity: Partial<Activity>) {
  // Stands in for the list that fetches the activities: it renders one, through the slot under test.
  const ActivityListStub = defineComponent({
    setup(_, { slots }) {
      return () => h('div', slots.activity?.({ class: '', activity: { extras: {}, ...activity } }))
    },
  })
  return mount(UserActivityList, {
    props: { user: 'u1' },
    global: { provide: { [configKey as symbol]: {} }, stubs: { ActivityList: ActivityListStub } },
  })
}

describe('UserActivityList', () => {
  it('names a visualization as plain text, without a link to the page it does not have yet', () => {
    const wrapper = mountWith({ key: 'visualization:created', related_to: 'Habitants de Bretagne', related_to_kind: 'Indicator', related_to_url: 'http://www.test/visualizations/v1/' })
    expect(wrapper.text()).toContain('a créé la visualisation')
    expect(wrapper.text()).toContain('Habitants de Bretagne')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.find('.link').exists()).toBe(false)
  })

  it('links another object to its page', () => {
    const wrapper = mountWith({ key: 'reuse:created', related_to: 'Ma réutilisation', related_to_kind: 'Reuse', related_to_url: 'http://www.test/reuses/r1/' })
    expect(wrapper.get('a.link').attributes('href')).toBe('http://www.test/reuses/r1/')
  })
})
