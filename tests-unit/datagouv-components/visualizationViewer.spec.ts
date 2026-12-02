// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import VisualizationViewer from '~/datagouv-components/src/components/Visualization/VisualizationViewer.vue'
import type { Visualization } from '~/datagouv-components/src/types/visualizations'

const chart = {
  title: 'Mon graphique',
  content: {
    class: 'Chart',
    x_axis: { column_x: 'annee', type: 'discrete', sort_x_by: null, sort_x_direction: null, limit: null },
    y_axis: { label: null, min: null, max: null, unit: null, unit_position: null },
    series: [{ type: 'line', column_y: 'n', aggregate_y: null, resource_id: 'r', column_x_name_override: null, filters: null }],
  },
} as unknown as Visualization

const ChartViewerWrapperStub = defineComponent({
  name: 'ChartViewerWrapper',
  props: { chart: { type: Object, required: true } },
  setup: (props, { expose }) => {
    expose({ capture: async () => 'image' })
    return () => h('div', { 'class': 'chart-viewer-wrapper-stub', 'data-title': (props.chart as Visualization).title })
  },
})

const IndicatorViewerStub = defineComponent({
  name: 'IndicatorViewer',
  props: { indicator: { type: Object, required: true } },
  setup: (props, { expose }) => {
    expose({ capture: () => null })
    return () => h('div', { 'class': 'indicator-viewer-stub', 'data-title': (props.indicator as Visualization).title })
  },
})

const indicator = {
  title: 'Mon chiffre clé',
  content: {
    class: 'Indicator',
    resource_id: 'r',
    column: 'n',
    aggregate: 'sum',
    filters: null,
    unit: null,
    unit_position: null,
  },
} as unknown as Visualization

function mountViewer(visualization: Visualization) {
  return mount(VisualizationViewer, {
    props: { visualization },
    global: { stubs: { ChartViewerWrapper: ChartViewerWrapperStub, IndicatorViewer: IndicatorViewerStub } },
  })
}

describe('VisualizationViewer', () => {
  it('renders a chart with the chart viewer', () => {
    const wrapper = mountViewer(chart)
    expect(wrapper.get('.chart-viewer-wrapper-stub').attributes('data-title')).toBe('Mon graphique')
    expect(wrapper.find('[data-testid="visualization-unsupported"]').exists()).toBe(false)
  })

  it('captures the chart image', async () => {
    const wrapper = mountViewer(chart)
    expect(await wrapper.vm.capture()).toBe('image')
  })

  it('says an unknown class is not supported', () => {
    const wrapper = mountViewer({ ...chart, content: { class: 'Map' } } as unknown as Visualization)
    const unsupported = wrapper.get('[data-testid="visualization-unsupported"]')
    expect(unsupported.text()).toContain('Cette visualisation ne peut pas être affichée')
    expect(unsupported.text()).toContain('Ce type de visualisation n’est pas encore pris en charge.')
    expect(wrapper.find('.chart-viewer-wrapper-stub').exists()).toBe(false)
  })

  it('captures nothing for an unknown class', async () => {
    const wrapper = mountViewer({ ...chart, content: { ...chart.content, class: 'Map' } } as unknown as Visualization)
    expect(await wrapper.vm.capture()).toBeNull()
  })

  it('renders an indicator with the indicator viewer', () => {
    const wrapper = mountViewer(indicator)
    expect(wrapper.get('.indicator-viewer-stub').attributes('data-title')).toBe('Mon chiffre clé')
    expect(wrapper.find('[data-testid="visualization-unsupported"]').exists()).toBe(false)
    expect(wrapper.find('.chart-viewer-wrapper-stub').exists()).toBe(false)
  })

  it('captures no image for an indicator', async () => {
    const wrapper = mountViewer(indicator)
    expect(await wrapper.vm.capture()).toBeNull()
  })
})
