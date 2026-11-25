// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { RiBarChartBoxLine, RiLineChartLine } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import ChartCard from '~/datagouv-components/src/components/ChartCard.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { Visualization } from '~/datagouv-components/src/types/visualizations'

const chart = {
  class: 'Chart',
  id: 'chart-1',
  title: 'Mon graphique',
  description: '',
  private: false,
  deleted_at: null,
  image: null,
  page: 'https://www.data.gouv.fr/visualizations/mon-graphique/',
  last_modified: '2026-11-16T00:00:00Z',
  organization: null,
  owner: null,
  metrics: { views: 3 },
  series: [{ type: 'line' }],
} as unknown as Visualization

function mountCard(visualization: Visualization) {
  return mount(ChartCard, {
    props: { chart: visualization },
    global: { provide: { [configKey as symbol]: {} } },
  })
}

describe('ChartCard', () => {
  it('renders a line chart with its title and the line icon', () => {
    const wrapper = mountCard(chart)
    expect(wrapper.text()).toContain('Mon graphique')
    expect(wrapper.findComponent(RiLineChartLine).exists()).toBe(true)
  })

  it('renders a line chart of an older udata, which sends no class, with the line icon', () => {
    const { class: _, ...legacyChart } = chart
    const wrapper = mountCard(legacyChart as unknown as Visualization)
    expect(wrapper.findComponent(RiLineChartLine).exists()).toBe(true)
  })

  it('renders a visualization of an unknown class, which has no series, with the bar icon', () => {
    const wrapper = mountCard({ ...chart, class: 'Map', title: 'Ma carte', series: undefined } as unknown as Visualization)
    expect(wrapper.text()).toContain('Ma carte')
    expect(wrapper.findComponent(RiBarChartBoxLine).exists()).toBe(true)
  })

  it('gives the bar icon to an unknown class whatever its series', () => {
    const wrapper = mountCard({ ...chart, class: 'Map', series: [{ type: 'line' }] } as unknown as Visualization)
    expect(wrapper.findComponent(RiBarChartBoxLine).exists()).toBe(true)
    expect(wrapper.findComponent(RiLineChartLine).exists()).toBe(false)
  })
})
