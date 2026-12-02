// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { RiBarChartBoxLine, RiLineChartLine, RiNumbersLine } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import CardMedia from '~/datagouv-components/src/components/CardMedia.vue'
import VisualizationCard from '~/datagouv-components/src/components/VisualizationCard.vue'
import IndicatorViewer from '~/datagouv-components/src/components/Visualization/IndicatorViewer.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { Visualization } from '~/datagouv-components/src/types/visualizations'

const chart = {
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
  content: { class: 'Chart', series: [{ type: 'line' }] },
} as unknown as Visualization

function mountCard(visualization: Visualization, visualizationUrl?: string) {
  return mount(VisualizationCard, {
    props: { visualization, visualizationUrl },
    global: { provide: { [configKey as symbol]: {} }, stubs: { IndicatorViewer: true, AppLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
  })
}

describe('VisualizationCard', () => {
  it('renders a line chart with its title and the line icon', () => {
    const wrapper = mountCard(chart)
    expect(wrapper.text()).toContain('Mon graphique')
    expect(wrapper.findComponent(RiLineChartLine).exists()).toBe(true)
  })

  it('links to the visualization page, or to the URL it is given', () => {
    expect(mountCard(chart).get('a').attributes('href')).toBe('https://www.data.gouv.fr/visualizations/mon-graphique/')
    expect(mountCard(chart, '/admin/beta/visualizations/chart-1').get('a').attributes('href')).toBe('/admin/beta/visualizations/chart-1')
  })

  it('renders a visualization of an unknown class, which has no series, with the bar icon', () => {
    const wrapper = mountCard({ ...chart, title: 'Ma carte', content: { class: 'Map' } } as unknown as Visualization)
    expect(wrapper.text()).toContain('Ma carte')
    expect(wrapper.findComponent(RiBarChartBoxLine).exists()).toBe(true)
  })

  it('gives the bar icon to an unknown class whatever its series', () => {
    const wrapper = mountCard({ ...chart, content: { class: 'Map', series: [{ type: 'line' }] } } as unknown as Visualization)
    expect(wrapper.findComponent(RiBarChartBoxLine).exists()).toBe(true)
    expect(wrapper.findComponent(RiLineChartLine).exists()).toBe(false)
  })

  it('renders a key figure with IndicatorViewer and the numbers icon, not an image', () => {
    const indicator = {
      ...chart,
      title: 'Mon chiffre clé',
      content: { class: 'Indicator', resource_id: 'resource-1', aggregate: 'count' },
    } as unknown as Visualization
    const wrapper = mountCard(indicator)
    expect(wrapper.text()).toContain('Mon chiffre clé')
    const viewer = wrapper.findComponent(IndicatorViewer)
    expect(viewer.exists()).toBe(true)
    expect(viewer.props('size')).toBe('card')
    expect(viewer.props('indicator')).toMatchObject({ id: 'chart-1', content: { class: 'Indicator' } })
    expect(wrapper.findComponent(RiNumbersLine).exists()).toBe(true)
    expect(wrapper.findComponent(CardMedia).exists()).toBe(false)
  })

  it('keeps the image of a chart, without IndicatorViewer', () => {
    const wrapper = mountCard(chart)
    expect(wrapper.findComponent(CardMedia).exists()).toBe(true)
    expect(wrapper.findComponent(IndicatorViewer).exists()).toBe(false)
  })
})
