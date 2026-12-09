import { RiBarChartBoxLine, RiNumbersLine } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import { copyFilter, isChart, isIndicator, normalizeUnit, toOwnedForm, unitParts, visualizationTypeIcon, visualizationTypeLabel, visualizationTypeOptions } from '~/datagouv-components/src/functions/visualizations'
import type { GenericFilter, Visualization } from '~/datagouv-components/src/types/visualizations'

const t = (key: string, options?: Record<string, string | number> | number) =>
  typeof options === 'object' ? key.replace(/\{(\w+)\}/g, (_, name: string) => String(options[name])) : key

const chart = { content: { class: 'Chart', series: [] } } as unknown as Visualization
const indicator = { content: { class: 'Indicator' } } as unknown as Visualization
const map = { content: { class: 'Map' } } as unknown as Visualization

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

describe('isIndicator', () => {
  it('tells an indicator', () => {
    expect(isIndicator(indicator)).toBe(true)
    expect(isIndicator(chart)).toBe(false)
    expect(isIndicator(map)).toBe(false)
  })
})

describe('visualizationTypeLabel for an indicator', () => {
  it('labels an indicator', () => {
    expect(visualizationTypeLabel(indicator, t)).toBe('Indicateur')
  })
})

describe('visualizationTypeOptions', () => {
  it('lists the visualization types by their class, the value the API filters on', () => {
    expect(visualizationTypeOptions(t)).toEqual([
      { class: 'Chart', label: 'Graphique', pluralLabel: 'Graphiques', icon: RiBarChartBoxLine },
      { class: 'Indicator', label: 'Indicateur', pluralLabel: 'Indicateurs', icon: RiNumbersLine },
    ])
  })
})

describe('visualizationTypeIcon', () => {
  it('gives each type its own icon', () => {
    expect(visualizationTypeIcon('Chart')).toBe(RiBarChartBoxLine)
    expect(visualizationTypeIcon('Indicator')).toBe(RiNumbersLine)
  })
})

describe('normalizeUnit', () => {
  it('trims the unit', () => {
    expect(normalizeUnit(' € ')).toBe('€')
  })

  it('stores a missing or blank unit as null', () => {
    expect(normalizeUnit('')).toBeNull()
    expect(normalizeUnit('  ')).toBeNull()
    expect(normalizeUnit(null)).toBeNull()
  })
})

describe('unitParts', () => {
  it('puts the unit after the value by default', () => {
    expect(unitParts('3', 'kg', 'suffix')).toEqual(['3', 'kg'])
    expect(unitParts('3', 'kg', null)).toEqual(['3', 'kg'])
  })

  it('puts a prefix unit first', () => {
    expect(unitParts('3', '€', 'prefix')).toEqual(['€', '3'])
  })

  it('gives the value alone without a unit, a blank one included', () => {
    expect(unitParts('3', null, 'prefix')).toEqual(['3'])
    expect(unitParts('3', ' ', 'suffix')).toEqual(['3'])
  })
})

describe('toOwnedForm', () => {
  it('names the organization by its id, without owner', () => {
    expect(toOwnedForm({ organization: { id: 'o' }, owner: null } as unknown as Parameters<typeof toOwnedForm>[0])).toEqual({ organization: 'o', owner: null })
  })

  it('names the owner by its id without organization', () => {
    expect(toOwnedForm({ organization: null, owner: { id: 'u' } } as unknown as Parameters<typeof toOwnedForm>[0])).toEqual({ organization: null, owner: 'u' })
  })
})

describe('copyFilter', () => {
  it('copies a nested filter deeply', () => {
    const filter: GenericFilter = { _cls: 'AndFilters', filters: [{ _cls: 'Filter', column: 'c', condition: 'exact', value: 'v' }] }
    const copy = copyFilter(filter)
    expect(copy).toEqual(filter)
    expect((copy as typeof filter).filters[0]).not.toBe(filter.filters[0])
  })

  it('keeps no filter as null', () => {
    expect(copyFilter(null)).toBeNull()
  })
})
