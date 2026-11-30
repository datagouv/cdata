import { describe, expect, it } from 'vitest'
import { isChart, visualizationTypeLabel } from '~/datagouv-components/src/functions/visualizations'
import type { Visualization } from '~/datagouv-components/src/types/visualizations'

const t = (key: string, options?: Record<string, string | number> | number) =>
  typeof options === 'object' ? key.replace(/\{(\w+)\}/g, (_, name: string) => String(options[name])) : key

const chart = { class: 'Chart', series: [] } as unknown as Visualization
const map = { class: 'Map' } as unknown as Visualization

describe('isChart', () => {
  it('accepts a chart', () => {
    expect(isChart(chart)).toBe(true)
  })

  it('refuses another class', () => {
    expect(isChart(map)).toBe(false)
  })
})

describe('visualizationTypeLabel', () => {
  it('labels a chart', () => {
    expect(visualizationTypeLabel(chart, t)).toBe('Graphique')
  })

  it('names the class it does not support', () => {
    expect(visualizationTypeLabel(map, t)).toBe('Type non pris en charge (Map)')
  })
})
