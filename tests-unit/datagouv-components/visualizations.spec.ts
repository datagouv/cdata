import { RiBarChartBoxLine, RiNumbersLine } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import { isChart, isIndicator, visualizationClass, visualizationTypeIcon, visualizationTypeLabel, visualizationTypeOptions } from '~/datagouv-components/src/functions/visualizations'
import type { Visualization } from '~/datagouv-components/src/types/visualizations'

const t = (key: string, options?: Record<string, string | number> | number) =>
  typeof options === 'object' ? key.replace(/\{(\w+)\}/g, (_, name: string) => String(options[name])) : key

const chart = { class: 'Chart', series: [] } as unknown as Visualization
const indicator = { class: 'Indicator' } as unknown as Visualization
const map = { class: 'Map' } as unknown as Visualization
// udata before visualizations sends charts without `class`
const legacyChart = { series: [] } as unknown as Visualization

describe('visualizationClass', () => {
  it('reads the class', () => {
    expect(visualizationClass(map)).toBe('Map')
  })

  it('reads a chart of an older udata, which sends no class', () => {
    expect(visualizationClass(legacyChart)).toBe('Chart')
  })
})

describe('isChart', () => {
  it('accepts a chart, with or without class', () => {
    expect(isChart(chart)).toBe(true)
    expect(isChart(legacyChart)).toBe(true)
  })

  it('refuses another class', () => {
    expect(isChart(map)).toBe(false)
  })
})

describe('visualizationTypeLabel', () => {
  it('labels a chart, with or without class', () => {
    expect(visualizationTypeLabel(chart, t)).toBe('Graphique')
    expect(visualizationTypeLabel(legacyChart, t)).toBe('Graphique')
  })

  it('names the class it does not support', () => {
    expect(visualizationTypeLabel(map, t)).toBe('Type non pris en charge (Map)')
  })
})

describe('isIndicator', () => {
  it('tells an indicator', () => {
    expect(isIndicator(indicator)).toBe(true)
    expect(isIndicator(chart)).toBe(false)
    expect(isIndicator(legacyChart)).toBe(false)
    expect(isIndicator(map)).toBe(false)
  })
})

describe('visualizationTypeLabel for an indicator', () => {
  it('labels an indicator', () => {
    expect(visualizationTypeLabel(indicator, t)).toBe('Chiffre clé')
  })
})

describe('visualizationTypeOptions', () => {
  it('lists the visualization types', () => {
    expect(visualizationTypeOptions(t).map(o => [o.class, o.filter, o.label, o.pluralLabel, o.icon])).toEqual([
      ['Chart', 'chart', 'Graphique', 'Graphiques', RiBarChartBoxLine],
      ['Indicator', 'indicator', 'Chiffre clé', 'Chiffres clés', RiNumbersLine],
    ])
  })
})

describe('visualizationTypeIcon', () => {
  it('gives each type its own icon', () => {
    expect(visualizationTypeIcon('Chart')).toBe(RiBarChartBoxLine)
    expect(visualizationTypeIcon('Indicator')).toBe(RiNumbersLine)
  })
})
