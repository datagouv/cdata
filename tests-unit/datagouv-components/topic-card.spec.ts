// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ObjectCardShortDescription from '~/datagouv-components/src/components/ObjectCardShortDescription.vue'
import TopicCard from '~/datagouv-components/src/components/TopicCard.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { TopicV2 } from '~/datagouv-components/src/types/topics'

const topic = {
  id: 'topic-1',
  name: 'Mon thème',
  description: 'Une description du thème',
  page: 'https://www.data.gouv.fr/topics/mon-theme/',
  organization: null,
  owner: null,
  last_modified: '2026-11-16T00:00:00Z',
} as unknown as TopicV2

function mountCard(props: { showDescription?: boolean, titleTag?: 'h2' | 'p' } = {}) {
  return mount(TopicCard, {
    props: { topic, ...props },
    global: { provide: { [configKey as symbol]: {} }, stubs: { AppLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
  })
}

describe('TopicCard', () => {
  it('shows the description and an h3 title by default', () => {
    const wrapper = mountCard()
    expect(wrapper.findComponent(ObjectCardShortDescription).text()).toBe('Une description du thème')
    expect(wrapper.get('h3').text()).toContain('Mon thème')
  })

  it('hides the description when showDescription is false', () => {
    expect(mountCard({ showDescription: false }).findComponent(ObjectCardShortDescription).exists()).toBe(false)
  })

  it('renders the title with the given tag', () => {
    const wrapper = mountCard({ titleTag: 'p' })
    expect(wrapper.find('h3').exists()).toBe(false)
    expect(wrapper.get('p').text()).toContain('Mon thème')
  })
})
