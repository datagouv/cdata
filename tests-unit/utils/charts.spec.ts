import { describe, expect, it } from 'vitest'
import type { ChartForm, ColumnDefinition, DataSeriesForm, GenericFilter, TranslationFunction } from '@datagouv/components-next'
import { toChartApi } from '~/datagouv-components/src/functions/charts'
import { aggregateOptions, applySerieCalculation, calculationNeedsColumn, canAddSeries, chartTypeEnabled, columnsTakenByOthers, columnYMessage, fillSeriesColumnY, getSerieCalculation, getSerieColumnYOptions, keepValidSortCombined, newSeriesForm, serieRequiresColumnY } from '~/utils/charts'

describe('keepValidSortCombined', () => {
  it('returns empty string when current sort is empty', () => {
    expect(keepValidSortCombined('', ['axis_x-asc', 'axis_x-desc'])).toBe('')
  })

  it('preserves a sort value that is still available', () => {
    expect(keepValidSortCombined('axis_x-asc', ['axis_x-asc', 'axis_x-desc'])).toBe('axis_x-asc')
  })

  it('resets to empty string when the sort value is no longer available', () => {
    expect(keepValidSortCombined('axis_y-asc', ['axis_x-asc', 'axis_x-desc'])).toBe('')
  })
})

const COLUMNS: Array<ColumnDefinition> = [
  { name: 'region', type: 'text' },
  { name: 'logements', type: 'number' },
  { name: 'taux', type: 'number' },
]

function serie(overrides: Partial<DataSeriesForm> = {}): DataSeriesForm {
  return { type: 'histogram', column_y: 'region', aggregate_y: 'count', resource_id: 'r1', filters: null, column_x_name_override: null, ...overrides }
}

function form(series: DataSeriesForm): ChartForm {
  return {
    title: '',
    description: '',
    private: false,
    owned: { organization: 'org', owner: null },
    x_axis: { column_x: 'region', type: 'discrete', limit: null, sort_combined: '' },
    y_axis: { label: '', min: null, max: null, unit: '', unit_position: 'suffix' },
    series: [series],
    filter: null,
    chart_type: 'histogram',
    extras: {},
  } as unknown as ChartForm
}

function sentSerie(s: DataSeriesForm) {
  const { aggregate_y, column_y } = toChartApi(form(s)).content.series[0]!
  return { aggregate_y, column_y }
}

describe('getSerieCalculation', () => {
  it.each([
    ['count', 'count'],
    ['sum', 'sum'],
    ['avg', 'avg'],
    ['min', 'min'],
    ['max', 'max'],
    [null, 'none'],
    ['', 'none'],
  ] as const)('reads aggregate_y %s as %s', (aggregate, calculation) => {
    expect(getSerieCalculation(serie({ aggregate_y: aggregate }))).toBe(calculation)
  })
})

describe('applySerieCalculation sends the same series as the former column + aggregation picker', () => {
  it('count counts the X column', () => {
    const s = serie({ column_y: 'logements', aggregate_y: 'sum' })
    applySerieCalculation(s, 'count', 'region', COLUMNS, [])
    expect(sentSerie(s)).toEqual({ aggregate_y: 'count', column_y: 'region' })
  })

  it.each(['sum', 'avg', 'min', 'max'] as const)('%s keeps a numeric Y column', (calculation) => {
    const s = serie({ column_y: 'taux', aggregate_y: null })
    applySerieCalculation(s, calculation, 'region', COLUMNS, [])
    expect(sentSerie(s)).toEqual({ aggregate_y: calculation, column_y: 'taux' })
  })

  it.each(['sum', 'avg', 'min', 'max'] as const)('%s after count picks the first numeric column', (calculation) => {
    const s = serie()
    applySerieCalculation(s, calculation, 'region', COLUMNS, [])
    expect(sentSerie(s)).toEqual({ aggregate_y: calculation, column_y: 'logements' })
  })

  it('none sends raw values of the current Y column', () => {
    const s = serie({ column_y: 'taux', aggregate_y: 'avg' })
    applySerieCalculation(s, 'none', 'region', COLUMNS, [])
    expect(sentSerie(s)).toEqual({ aggregate_y: null, column_y: 'taux' })
  })

  it('none after count keeps the X column as Y column', () => {
    const s = serie()
    applySerieCalculation(s, 'none', 'region', COLUMNS, [])
    expect(sentSerie(s)).toEqual({ aggregate_y: null, column_y: 'region' })
  })

  it.each(['sum', 'avg', 'min', 'max'] as const)('%s after count picks a numeric column the other series do not show', (calculation) => {
    const s = serie()
    applySerieCalculation(s, calculation, 'region', COLUMNS, ['logements'])
    expect(sentSerie(s)).toEqual({ aggregate_y: calculation, column_y: 'taux' })
  })

  describe('with a numeric X column', () => {
    const NUMERIC_X_COLUMNS: Array<ColumnDefinition> = [
      { name: 'annee', type: 'number' },
      { name: 'logements', type: 'number' },
      { name: 'taux', type: 'number' },
    ]

    it.each(['sum', 'avg', 'min', 'max'] as const)('%s after count leaves the X column for a free numeric column', (calculation) => {
      const s = serie({ column_y: 'annee', aggregate_y: 'count' })
      applySerieCalculation(s, calculation, 'annee', NUMERIC_X_COLUMNS, ['logements'])
      expect(sentSerie(s)).toEqual({ aggregate_y: calculation, column_y: 'taux' })
    })

    it('keeps the X column as Y column when the count goes to raw values', () => {
      const s = serie({ column_y: 'annee', aggregate_y: 'count' })
      applySerieCalculation(s, 'none', 'annee', NUMERIC_X_COLUMNS, [])
      expect(sentSerie(s)).toEqual({ aggregate_y: null, column_y: 'annee' })
    })

    it.each(['sum', 'avg', 'min', 'max'] as const)('%s after count keeps the calculation without a Y column when X is the only numeric column', (calculation) => {
      const s = serie({ column_y: 'annee', aggregate_y: 'count' })
      applySerieCalculation(s, calculation, 'annee', [{ name: 'annee', type: 'number' }, { name: 'region', type: 'text' }], [])
      expect(sentSerie(s)).toEqual({ aggregate_y: calculation, column_y: '' })
    })

    it('keeps the X column when it was chosen as Y column of another calculation', () => {
      const s = serie({ column_y: 'annee', aggregate_y: 'avg' })
      applySerieCalculation(s, 'sum', 'annee', NUMERIC_X_COLUMNS, [])
      expect(sentSerie(s)).toEqual({ aggregate_y: 'sum', column_y: 'annee' })
    })
  })

  it('keeps a numeric Y column even when another series shows it', () => {
    const s = serie({ column_y: 'logements', aggregate_y: null })
    applySerieCalculation(s, 'sum', 'region', COLUMNS, ['logements'])
    expect(sentSerie(s)).toEqual({ aggregate_y: 'sum', column_y: 'logements' })
  })

  it('falls back to the first numeric column when the other series show them all', () => {
    const s = serie()
    applySerieCalculation(s, 'sum', 'region', COLUMNS, ['logements', 'taux'])
    expect(sentSerie(s)).toEqual({ aggregate_y: 'sum', column_y: 'logements' })
  })

  it('chooses nothing while the columns are unknown, and keeps the calculation', () => {
    const s = serie({ column_y: 'logements', aggregate_y: 'avg' })
    applySerieCalculation(s, 'sum', 'region', null, [])
    expect(s).toMatchObject({ aggregate_y: 'sum', column_y: 'logements' })
  })

  it.each(['sum', 'none'] as const)('%s keeps the Y column while the columns are unknown', (calculation) => {
    const s = serie({ column_y: 'logements', aggregate_y: 'avg' })
    applySerieCalculation(s, calculation, 'region', null, [])
    expect(sentSerie(s)).toEqual({ aggregate_y: calculation === 'none' ? null : calculation, column_y: 'logements' })
  })
})

describe('a stored column the resource lacks', () => {
  it.each(['sum', 'avg', 'none'] as const)('stays the Y column when the calculation changes to %s', (calculation) => {
    const s = serie({ column_y: 'supprimee', aggregate_y: 'max' })
    applySerieCalculation(s, calculation, 'region', COLUMNS, [])
    expect(s.column_y).toBe('supprimee')
  })

  it('is left for a free column when a count of it goes to a sum', () => {
    const s = serie({ column_y: 'supprimee', aggregate_y: 'count' })
    applySerieCalculation(s, 'sum', 'supprimee', COLUMNS, [])
    expect(s).toMatchObject({ aggregate_y: 'sum', column_y: 'logements' })
  })

  it('does not hold back a column the resource has that the calculation cannot use', () => {
    const s = serie({ column_y: 'region', aggregate_y: null })
    applySerieCalculation(s, 'sum', 'taux', COLUMNS, [])
    expect(s).toMatchObject({ aggregate_y: 'sum', column_y: 'logements' })
  })
})

describe('columnsTakenByOthers', () => {
  it('lists the Y columns of the other series, not the series itself', () => {
    const first = serie({ column_y: 'logements' })
    const second = serie({ column_y: 'taux' })
    expect(columnsTakenByOthers([first, second], second)).toEqual(['logements'])
  })

  it('lists every series for a series not in the list yet', () => {
    expect(columnsTakenByOthers([serie({ column_y: 'logements' }), serie({ column_y: 'taux' })], serie())).toEqual(['logements', 'taux'])
  })
})

describe('getSerieColumnYOptions', () => {
  it.each(['sum', 'avg', 'min', 'max'] as const)('offers only numeric columns for %s', (calculation) => {
    expect(getSerieColumnYOptions(calculation, COLUMNS).map(c => c.name)).toEqual(['logements', 'taux'])
  })

  it('offers every column for raw values', () => {
    expect(getSerieColumnYOptions('none', COLUMNS).map(c => c.name)).toEqual(['region', 'logements', 'taux'])
  })
})

describe('calculationNeedsColumn', () => {
  it('asks for a Y column for raw values and every aggregate but a count', () => {
    expect((['none', 'count', 'sum', 'avg', 'min', 'max'] as const).filter(calculationNeedsColumn)).toEqual(['none', 'sum', 'avg', 'min', 'max'])
  })
})

describe('serieRequiresColumnY', () => {
  const calculations = [null, 'count', 'sum', 'avg', 'min', 'max'] as const

  it('requires a Y column when its calculation needs one, never for a count', () => {
    const known = () => COLUMNS
    expect(calculations.filter(aggregate_y => serieRequiresColumnY(serie({ aggregate_y, column_y: '' }), known))).toEqual([null, 'sum', 'avg', 'min', 'max'])
    expect(calculations.filter(aggregate_y => serieRequiresColumnY(serie({ aggregate_y, column_y: 'logements' }), known))).toEqual([])
  })

  it('reads the columns of the resource of the series', () => {
    const asked: Array<string> = []
    serieRequiresColumnY(serie({ aggregate_y: 'sum', column_y: '', resource_id: 'r2' }), (id) => {
      asked.push(id)
      return COLUMNS
    })
    expect(asked).toEqual(['r2'])
  })

  it('requires nothing while the columns of its resource are unknown', () => {
    expect(calculations.filter(aggregate_y => serieRequiresColumnY(serie({ aggregate_y, column_y: '' }), () => null))).toEqual([])
  })
})

describe('columnYMessage', () => {
  const t: TranslationFunction = key => key

  it('asks for the column of the calculation, or the column to show for raw values', () => {
    expect(columnYMessage(t, serie({ aggregate_y: 'sum', column_y: '' }))).toBe('Choisissez une colonne pour ce calcul.')
    expect(columnYMessage(t, serie({ aggregate_y: null, column_y: '' }))).toBe('Choisissez la colonne à afficher.')
  })
})

describe('aggregateOptions', () => {
  const t: TranslationFunction = key => key

  it('lists the calculations of a series or an indicator, all enabled with a number column', () => {
    expect(aggregateOptions(t, COLUMNS).map(option => [option.value, option.label, option.disabled])).toEqual([
      ['count', 'Compter les lignes', false],
      ['sum', 'Somme', false],
      ['avg', 'Moyenne', false],
      ['min', 'Minimum', false],
      ['max', 'Maximum', false],
    ])
  })

  it('disables the numeric calculations without a number column', () => {
    const textColumns = COLUMNS.filter(column => column.type !== 'number')
    expect(aggregateOptions(t, textColumns).filter(option => !option.disabled).map(option => option.value)).toEqual(['count'])
    expect(aggregateOptions(t, []).filter(option => !option.disabled).map(option => option.value)).toEqual(['count'])
  })

  it('disables no calculation while the columns are unknown', () => {
    expect(aggregateOptions(t, null).filter(option => option.disabled)).toEqual([])
  })
})

const RESOURCE_COLUMNS: Array<ColumnDefinition> = [
  { name: 'year', type: 'number' },
  { name: 'dep', type: 'text' },
  { name: 'nb', type: 'number' },
  { name: 'rate', type: 'number' },
]

describe('fillSeriesColumnY', () => {
  it('keeps the calculation on a numeric column the other series do not show', () => {
    const s = serie({ column_y: '', aggregate_y: 'max' })
    fillSeriesColumnY(s, 'year', RESOURCE_COLUMNS, ['nb'])
    expect(s).toMatchObject({ aggregate_y: 'max', column_y: 'rate' })
  })

  it('takes the first column when the others show them all', () => {
    const s = serie({ column_y: '', aggregate_y: 'sum' })
    fillSeriesColumnY(s, 'year', RESOURCE_COLUMNS, ['nb', 'rate'])
    expect(s).toMatchObject({ aggregate_y: 'sum', column_y: 'nb' })
  })

  it('shows raw values of any column but the X one', () => {
    const s = serie({ column_y: '', aggregate_y: null })
    fillSeriesColumnY(s, 'year', RESOURCE_COLUMNS, [])
    expect(s).toMatchObject({ aggregate_y: null, column_y: 'dep' })
  })

  it('counts the X column when the resource has no column for the calculation', () => {
    const s = serie({ column_y: '', aggregate_y: 'sum' })
    fillSeriesColumnY(s, 'dep', [{ name: 'dep', type: 'text' }], [])
    expect(s).toMatchObject({ aggregate_y: 'count', column_y: 'dep' })
  })

  it('leaves the column empty without any column to pick', () => {
    const s = serie({ column_y: '', aggregate_y: 'sum' })
    fillSeriesColumnY(s, '', [], [])
    expect(s.column_y).toBe('')
  })
})

describe('newSeriesForm', () => {
  const chartFilter: GenericFilter = { _cls: 'Filter', column: 'dep', condition: 'exact', value: '29' }

  function chartForm(series: Array<DataSeriesForm>, overrides: Partial<ChartForm> = {}) {
    return { ...form(series[0] ?? serie()), series, x_axis: { column_x: 'year', type: 'discrete', limit: null, sort_combined: '' }, ...overrides } as ChartForm
  }

  it('sums the first numeric column not used yet', () => {
    const created = newSeriesForm(chartForm([serie({ column_y: 'nb', aggregate_y: 'sum' })]), 'r1', RESOURCE_COLUMNS)
    expect(created).toMatchObject({ aggregate_y: 'sum', column_y: 'rate' })
  })

  it('falls back to the first numeric column when all are used', () => {
    const existing = [serie({ column_y: 'nb', aggregate_y: 'sum' }), serie({ column_y: 'rate', aggregate_y: 'max' })]
    expect(newSeriesForm(chartForm(existing), 'r1', RESOURCE_COLUMNS)).toMatchObject({ aggregate_y: 'sum', column_y: 'nb' })
  })

  it('adds a count series when the resource has no numeric column', () => {
    const textOnly: Array<ColumnDefinition> = [{ name: 'dep', type: 'text' }, { name: 'nom', type: 'text' }]
    const existing = chartForm([serie()], { x_axis: { column_x: 'dep', type: 'discrete', limit: null, sort_combined: '' } })
    expect(newSeriesForm(existing, 'r1', textOnly)).toMatchObject({ aggregate_y: 'count', column_y: 'dep' })
  })

  it('takes the type and a copy of the filter of the form, on the given resource, without X override', () => {
    const form = chartForm([serie()], { chart_type: 'line', filter: chartFilter })
    const created = newSeriesForm(form, 'r2', RESOURCE_COLUMNS)
    expect(created).toMatchObject({ type: 'line', filters: chartFilter, resource_id: 'r2', column_x_name_override: null })
    expect(created.filters).not.toBe(form.filter)
  })
})

describe('chartTypeEnabled', () => {
  it('offers pie and donut to a single series of raw values, a sum or a count only', () => {
    for (const type of ['pie', 'donut'] as const) {
      for (const aggregate_y of [null, '', 'sum', 'count'] as const) expect(chartTypeEnabled(type, [serie({ aggregate_y })])).toBe(true)
      expect(chartTypeEnabled(type, [])).toBe(true)
      expect(chartTypeEnabled(type, [serie(), serie()])).toBe(false)
    }
    expect(chartTypeEnabled('area', Array.from({ length: 8 }, () => serie()))).toBe(true)
  })

  it('does not offer a pie of averages, minimums or maximums', () => {
    for (const aggregate_y of ['avg', 'min', 'max'] as const) {
      expect(chartTypeEnabled('pie', [serie({ aggregate_y })])).toBe(false)
      expect(chartTypeEnabled('donut', [serie({ aggregate_y })])).toBe(false)
      expect(chartTypeEnabled('area', [serie({ aggregate_y })])).toBe(true)
    }
  })
})

describe('canAddSeries', () => {
  it('adds no series to a pie, and none past eight', () => {
    expect(canAddSeries({ series: [serie()], chart_type: 'pie' })).toBe(false)
    expect(canAddSeries({ series: [serie()], chart_type: 'donut' })).toBe(false)
    expect(canAddSeries({ series: [serie()], chart_type: 'histogram' })).toBe(true)
    expect(canAddSeries({ series: Array.from({ length: 8 }, () => serie()), chart_type: 'histogram' })).toBe(false)
  })
})
