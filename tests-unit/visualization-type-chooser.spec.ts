// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { DataSeriesForm, DataSeriesType, VisualizationClass } from '@datagouv/components-next'
import VisualizationTypeChooser from '~/components/Visualizations/VisualizationTypeChooser.vue'

function serie(aggregate_y: DataSeriesForm['aggregate_y'] = 'sum'): DataSeriesForm {
  return { type: 'histogram', column_y: 'nb', aggregate_y, resource_id: 'r1', filters: null, column_x_name_override: null }
}

function mountChooser(props: { modelValue: VisualizationClass, chartType?: DataSeriesType | null, chartTypeLocked?: boolean, chartTypeDescribedBy?: string, series?: Array<DataSeriesForm> }) {
  return mount(VisualizationTypeChooser, {
    props: { series: [serie()], ...props },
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

  it('offers Histogramme, Courbe, Aire, Camembert and Donut, in that order', () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram' })

    expect(wrapper.findAll('[data-testid="chart-type"] label').map(label => label.text())).toEqual(['Histogramme', 'Courbe', 'Aire', 'Camembert', 'Donut'])
  })

  it('disables pie and donut for a chart of two series and says why', () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram', series: [serie(), serie()] })
    const note = wrapper.get('[data-testid="chart-type"] p')

    for (const label of ['Camembert', 'Donut']) {
      expect(radio(wrapper, label).element.matches(':disabled')).toBe(true)
      expect(radio(wrapper, label).attributes('aria-describedby')).toBe(note.attributes('id'))
    }
    expect(note.text()).toBe('Un camembert ou un donut n’a qu’une seule série, en valeurs brutes, somme ou comptage.')
    expect(radio(wrapper, 'Aire').element.matches(':disabled')).toBe(false)
    expect(radio(wrapper, 'Aire').attributes('aria-describedby')).toBeUndefined()
  })

  it('enables pie and donut for a single series of sums, not of averages', () => {
    const sums = mountChooser({ modelValue: 'Chart', chartType: 'histogram', series: [serie('sum')] })
    expect(radio(sums, 'Camembert').element.matches(':disabled')).toBe(false)
    expect(sums.find('[data-testid="chart-type"] p').exists()).toBe(false)

    const averages = mountChooser({ modelValue: 'Chart', chartType: 'histogram', series: [serie('avg')] })
    expect(radio(averages, 'Camembert').element.matches(':disabled')).toBe(true)
    expect(radio(averages, 'Donut').element.matches(':disabled')).toBe(true)
    expect(averages.find('[data-testid="chart-type"] p').exists()).toBe(true)
  })

  it('emits the chosen class and chart type', async () => {
    const wrapper = mountChooser({ modelValue: 'Chart', chartType: 'histogram' })

    await radio(wrapper, 'Courbe').setValue()
    await radio(wrapper, 'Indicateur').setValue()

    expect(wrapper.emitted('update:modelValue')).toEqual([['Indicator']])
    expect(wrapper.emitted('update:chartType')).toEqual([['line']])
  })
})
