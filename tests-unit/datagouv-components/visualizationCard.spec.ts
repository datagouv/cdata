// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { RiAreaChartLine, RiBarChartBoxLine, RiBarChartLine, RiDonutChartLine, RiLineChartLine, RiNumbersLine, RiPieChartLine } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import CardMedia from '~/datagouv-components/src/components/CardMedia.vue'
import ObjectCard from '~/datagouv-components/src/components/ObjectCard.vue'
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

// The icon next to the title: CardMedia draws an icon of its own as the image placeholder.
function cardIcon(wrapper: ReturnType<typeof mountCard>) {
  return wrapper.findComponent(ObjectCard).props('icon')
}

describe('VisualizationCard', () => {
  it('renders a line chart with its title and the line icon', () => {
    const wrapper = mountCard(chart)
    expect(wrapper.text()).toContain('Mon graphique')
    expect(cardIcon(wrapper)).toBe(RiLineChartLine)
  })

  it.each([
    ['line', RiLineChartLine],
    ['histogram', RiBarChartLine],
    ['area', RiAreaChartLine],
    ['pie', RiPieChartLine],
    ['donut', RiDonutChartLine],
  ])('gives a %s chart its icon', (type, icon) => {
    const wrapper = mountCard({ ...chart, content: { class: 'Chart', series: [{ type }] } } as unknown as Visualization)
    expect(cardIcon(wrapper)).toBe(icon)
  })

  it('links to the visualization page, or to the URL it is given', () => {
    expect(mountCard(chart).get('a').attributes('href')).toBe('https://www.data.gouv.fr/visualizations/mon-graphique/')
    expect(mountCard(chart, '/admin/beta/visualizations/chart-1').get('a').attributes('href')).toBe('/admin/beta/visualizations/chart-1')
  })

  it('renders a visualization of an unknown class, which has no series, with the bar icon', () => {
    const wrapper = mountCard({ ...chart, title: 'Ma carte', content: { class: 'Map' } } as unknown as Visualization)
    expect(wrapper.text()).toContain('Ma carte')
    expect(cardIcon(wrapper)).toBe(RiBarChartBoxLine)
  })

  it('gives the bar icon to an unknown class whatever its series', () => {
    const wrapper = mountCard({ ...chart, content: { class: 'Map', series: [{ type: 'line' }] } } as unknown as Visualization)
    expect(cardIcon(wrapper)).toBe(RiBarChartBoxLine)
  })

  it('renders an indicator with IndicatorViewer and the numbers icon, not an image', () => {
    const indicator = {
      ...chart,
      title: 'Mon indicateur',
      content: { class: 'Indicator', resource_id: 'resource-1', aggregate: 'count' },
    } as unknown as Visualization
    const wrapper = mountCard(indicator)
    expect(wrapper.text()).toContain('Mon indicateur')
    const viewer = wrapper.findComponent(IndicatorViewer)
    expect(viewer.exists()).toBe(true)
    expect(viewer.props('size')).toBe('card')
    expect(viewer.props('indicator')).toMatchObject({ id: 'chart-1', content: { class: 'Indicator' } })
    expect(cardIcon(wrapper)).toBe(RiNumbersLine)
    expect(wrapper.findComponent(CardMedia).exists()).toBe(false)
  })

  it('badges a private or deleted visualization of any class, never a public one', () => {
    expect(mountCard(chart).text()).not.toContain('Brouillon')
    expect(mountCard({ ...chart, private: true, content: { class: 'Map' } } as unknown as Visualization).text()).toContain('Brouillon')
    expect(mountCard({ ...chart, deleted_at: '2026-12-01T00:00:00Z' } as unknown as Visualization).text()).toContain('Supprimé')
  })

  it('keeps the image of a chart, without IndicatorViewer', () => {
    const wrapper = mountCard(chart)
    expect(wrapper.findComponent(CardMedia).exists()).toBe(true)
    expect(wrapper.findComponent(IndicatorViewer).exists()).toBe(false)
  })
})
