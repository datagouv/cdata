import { describe, expect, it } from 'vitest'
import { MAX_CHART_SERIES } from '~/datagouv-components/src/functions/charts'
import { BAR_DECALS, CHART_COLORS, LINE_SYMBOLS, legendHeight, legendLabelMaxWidth, legendLabels, legendRows } from '~/datagouv-components/src/functions/chartStyle'

// The palette is a constraint of the limit: past it, two series would share a cue.
it('has a colour, a marker and a bar pattern for each series up to the limit', () => {
  expect(new Set(CHART_COLORS).size).toBeGreaterThanOrEqual(MAX_CHART_SERIES)
  expect(new Set(LINE_SYMBOLS).size).toBeGreaterThanOrEqual(MAX_CHART_SERIES)
  expect(new Set(BAR_DECALS.map(decal => JSON.stringify(decal ?? null))).size).toBeGreaterThanOrEqual(MAX_CHART_SERIES)
})

describe('legendRows', () => {
  it('keeps short labels on one row', () => {
    expect(legendRows([40, 40, 40], 600)).toBe(1)
  })

  it('wraps as ECharts does: an item that does not fit starts a row', () => {
    // 30px icon + label, 10px gap; 590px available at 600px.
    expect(legendRows([250, 250], 600)).toBe(1)
    expect(legendRows([250, 250, 250], 600)).toBe(2)
  })

  it('cuts long labels, two to a row in the image', () => {
    expect(legendLabelMaxWidth(448)).toBe(180)
    expect(legendRows(Array.from({ length: 8 }, () => 180), 448)).toBe(4)
  })

  it('gives a narrow chart a row per long label, cut to fit it', () => {
    expect(legendLabelMaxWidth(150)).toBe(110)
    expect(legendRows([110, 110, 110], 150)).toBe(3)
  })

  it('gives a label wider than the chart a row of its own', () => {
    expect(legendRows([40, 1000, 40], 600)).toBe(3)
  })

  it('has no row without a label', () => {
    expect(legendRows([], 600)).toBe(0)
    expect(legendHeight(0)).toBe(0)
  })

  it('adds a row and a gap per row', () => {
    expect(legendHeight(1)).toBe(24)
    expect(legendHeight(3)).toBe(72)
  })
})

describe('legendLabels', () => {
  // One pixel per character: the widths read as lengths.
  const measure = (text: string) => text.length

  it('leaves the labels that fit as they are', () => {
    expect(legendLabels(['Somme de nb', 'nb (2)'], 20, measure)).toEqual(['Somme de nb', 'nb (2)'])
  })

  it('cuts a long label in the middle, to the width, keeping its start and its end', () => {
    expect(legendLabels(['Somme de Part_logement_sociaux_gérés_OPH (%)'], 21, measure)).toEqual(['Somme de P…és_OPH (%)'])
  })

  it('keeps apart labels that differ by their end or by their start', () => {
    const labels = [
      'Somme de Part_logement_sociaux_gérés_OPH (%)',
      'Somme de Part_logement_sociaux_gérés_ESH (%)',
      'Somme de Part_logement_sociaux_gérés_SEM (%)',
      'Moyenne de Part_logement_sociaux_gérés_SEM (%)',
      'Somme de Part_logement_sociaux_gérés_OPH (%) (2)',
    ]
    const cut = legendLabels(labels, 21, measure)
    expect(new Set(cut).size).toBe(labels.length)
    expect(cut.every(label => measure(label) <= 21)).toBe(true)
  })

  it('measures a long label a few times, not once per character it loses', () => {
    let measured = 0
    const counting = (text: string) => {
      measured++
      return text.length
    }
    expect(legendLabels(['x'.repeat(1000)], 21, counting)).toEqual([`${'x'.repeat(10)}…${'x'.repeat(10)}`])
    expect(measured).toBeLessThan(20)
  })

  // Cut alike, they would read the same: whole, they differ.
  it('leaves whole the labels that differ only by their middle', () => {
    const labels = ['Somme de Part_logement_OPH_gérés (%)', 'Somme de Part_logement_ESH_gérés (%)', 'Somme de nb']
    expect(legendLabels(labels, 21, measure)).toEqual(labels)
  })
})
