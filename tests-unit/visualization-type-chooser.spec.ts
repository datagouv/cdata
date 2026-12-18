// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { DataSeriesType, VisualizationClass } from '@datagouv/components-next'
import VisualizationTypeChooser from '~/components/Visualizations/VisualizationTypeChooser.vue'

function mountChooser(props: { modelValue: VisualizationClass, chartType?: DataSeriesType | null, chartTypeLocked?: boolean, chartTypeDescribedBy?: string }) {
  return mount(VisualizationTypeChooser, {
    props,
    global: { mocks: { $t: (key: string) => key } },
  })
}

function radio(wrapper: { findAll: ReturnType<typeof mountChooser>['findAll'] }, label: string) {
  const found = wrapper.findAll('label').find(node => node.text() === label)
  if (!found) throw new Error(`No radio labelled ${label}`)
  return found.find('input[type="radio"]')
}

describe('VisualizationTypeChooser', () => {
  it('shows the chart types for a chart only', () => {
    expect(mountChooser({ modelValue: 'Chart', chartType: 'histogram' }).find('[data-testid="chart-type"]').exists()).toBe(true)
    expect(mountChooser({ modelValue: 'Indicator' }).find('[data-testid="chart-type"]').exists()).toBe(false)
  })

  it('names the two classes « Graphique » and « Indicateur », both enabled', () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram' })

    expect(radio(wrapper, 'Graphique').element.matches(':disabled')).toBe(false)
    expect(radio(wrapper, 'Indicateur').element.matches(':disabled')).toBe(false)
    expect(wrapper.text()).not.toContain('Le type ne peut plus être modifié')
  })

  it('locks the chart types but not the class row', () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram', chartTypeLocked: true })

    expect(radio(wrapper, 'Histogramme').element.matches(':disabled')).toBe(true)
    expect(radio(wrapper, 'Courbe').element.matches(':disabled')).toBe(true)
    expect(radio(wrapper, 'Graphique').element.matches(':disabled')).toBe(false)
    expect(radio(wrapper, 'Indicateur').element.matches(':disabled')).toBe(false)
  })

  it('describes the chart types by the given element', () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram', chartTypeLocked: true, chartTypeDescribedBy: 'why-locked' })

    expect(wrapper.get('[data-testid="chart-type"]').attributes('aria-describedby')).toBe('why-locked')
  })

  it('emits the chosen class and chart type', async () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram' })

    await radio(wrapper, 'Courbe').setValue()
    await radio(wrapper, 'Indicateur').setValue()

    expect(wrapper.emitted('update:modelValue')).toEqual([['Indicator']])
    expect(wrapper.emitted('update:chartType')).toEqual([['line']])
  })
})
