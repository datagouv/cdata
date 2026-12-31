import { describe, expect, it } from 'vitest'
import { MAX_CHART_SERIES } from '~/datagouv-components/src/functions/charts'
import { BAR_DECALS, CHART_COLORS, LINE_SYMBOLS, legendHeight, legendLabelMaxWidth, legendLabels, legendRows, pieSliceDecal } from '~/datagouv-components/src/functions/chartStyle'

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

  // Rows as ECharts draws them: 12px tall, 10px apart, 5px padding.
  it('adds a row and a gap per row', () => {
    expect(legendHeight(1)).toBe(22)
    expect(legendHeight(3)).toBe(66)
  })
})

describe('legendLabels', () => {
  // One pixel per character: the widths read as lengths.
  const measure = (text: string) => text.length

  it('leaves the labels that fit as they are', () => {
    expect(legendLabels(['Somme de nb', 'nb (2)'], 20, measure, [1, 2])).toEqual(['Somme de nb', 'nb (2)'])
  })

  it('cuts a long label in the middle, to the width, keeping its start and its end', () => {
    expect(legendLabels(['Somme de Part_logement_sociaux_gérés_OPH (%)'], 21, measure, [1])).toEqual(['Somme de P…és_OPH (%)'])
  })

  it('keeps apart labels that differ by their end or by their start', () => {
    const labels = [
      'Somme de Part_logement_sociaux_gérés_OPH (%)',
      'Somme de Part_logement_sociaux_gérés_ESH (%)',
      'Somme de Part_logement_sociaux_gérés_SEM (%)',
      'Moyenne de Part_logement_sociaux_gérés_SEM (%)',
      'Somme de Part_logement_sociaux_gérés_OPH (%) (2)',
    ]
    const cut = legendLabels(labels, 21, measure, [1, 2, 3, 4, 5])
    expect(new Set(cut).size).toBe(labels.length)
    expect(cut.every(label => measure(label) <= 21)).toBe(true)
  })

  it('measures a long label a few times, not once per character it loses', () => {
    let measured = 0
    const counting = (text: string) => {
      measured++
      return text.length
    }
    expect(legendLabels(['x'.repeat(1000)], 21, counting, [1])).toEqual([`${'x'.repeat(10)}…${'x'.repeat(10)}`])
    expect(measured).toBeLessThan(20)
  })

  it('numbers the labels that differ only by their middle', () => {
    const labels = ['Somme de Part_logement_OPH_gérés (%)', 'Somme de Part_logement_ESH_gérés (%)', 'Somme de nb']
    expect(legendLabels(labels, 21, measure, [1, 2, 3])).toEqual(['Somme de…érés (%) (1)', 'Somme de…érés (%) (2)', 'Somme de nb'])
  })

  it('colliding cut labels stay within the width', () => {
    const labels = ['OPH', 'ESH', 'SEM', 'SA', 'COOP', 'EPL', 'OPAC', 'SCIC'].map(kind => `Somme de Part_logement_${kind}_gérés (%)`)
    const cut = legendLabels(labels, 21, measure, labels.map((_, index) => index + 1))
    expect(cut.every(label => measure(label) <= 21)).toBe(true)
    expect(new Set(cut).size).toBe(labels.length)
    expect(cut.every((label, index) => label.endsWith(` (${index + 1})`))).toBe(true)
  })

  it('numbers the colliding labels with the numbers given', () => {
    const labels = ['Somme de Part_logement_OPH_gérés (%)', 'Somme de Part_logement_ESH_gérés (%)']
    expect(legendLabels(labels, 21, measure, [2, 3])).toEqual(['Somme de…érés (%) (2)', 'Somme de…érés (%) (3)'])
  })

  it('numbers a label whose cut reads like another series label', () => {
    const labels = ['Somme de Part_logement_OPH_gérés (%)', 'Somme de …érés (%)']
    const cut = legendLabels(labels, 18, measure, [1, 2])
    expect(new Set(cut).size).toBe(2)
    expect(cut.every(label => measure(label) <= 18)).toBe(true)
  })
})

describe('pieSliceDecal', () => {
  it('gives up to 64 pie slices a distinct colour and pattern pair', () => {
    const pairs = Array.from({ length: 64 }, (_, i) => `${CHART_COLORS[i % CHART_COLORS.length]}|${JSON.stringify(pieSliceDecal(i) ?? null)}`)
    expect(new Set(pairs).size).toBe(64)
  })

  it('gives the first eight pie slices eight patterns', () => {
    expect(new Set(Array.from({ length: 8 }, (_, i) => JSON.stringify(pieSliceDecal(i) ?? null))).size).toBe(8)
  })
})
