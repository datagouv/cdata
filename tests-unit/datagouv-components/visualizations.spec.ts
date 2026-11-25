import { describe, expect, it } from 'vitest'
import { isChart, unsupportedVisualizationLabel, visualizationClass, visualizationTypeLabel } from '~/datagouv-components/src/functions/visualizations'
import type { Visualization } from '~/datagouv-components/src/types/visualizations'

const t = (key: string, options?: Record<string, string | number> | number) =>
  typeof options === 'object' ? key.replace(/\{(\w+)\}/g, (_, name: string) => String(options[name])) : key

const chart = { class: 'Chart', series: [] } as unknown as Visualization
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

describe('unsupportedVisualizationLabel', () => {
  it('says the type is not supported', () => {
    expect(unsupportedVisualizationLabel(t)).toBe('Type de visualisation non pris en charge')
  })
})
