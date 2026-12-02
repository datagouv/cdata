import { describe, expect, it } from 'vitest'
import type { ChartContent, ChartDraft, ChartForm, GenericFilter } from '@datagouv/components-next'
import { applyChartToolResult } from '~/components/Charts/applyChartToolResult'
import type { ChartToolResult } from '~/utils/assistant'

const filter = { _cls: 'Filter', column: 'region', condition: 'exact', value: 'Bretagne' } as unknown as GenericFilter

function makeForm(): ChartForm {
  return {
    title: 'Old',
    description: 'Old description',
    private: true,
    owned: { owner: 'user-1', organization: null },
    x_axis: { column_x: 'a', type: 'discrete', limit: null, sort_combined: '' },
    y_axis: { label: 'old label', min: 1, max: 9, unit: 'kg', unit_position: 'prefix' },
    series: [{ type: 'line', column_y: 'old', aggregate_y: '', resource_id: 'old-res', filters: null, column_x_name_override: null }],
    extras: { keep: 'me' },
    chart_type: 'line',
    filter: null,
  } as unknown as ChartForm
}

function makeChart(overrides: Partial<ChartContent> = {}): ChartDraft {
  return {
    title: 'New',
    description: 'New description',
    content: {
      class: 'Chart',
      x_axis: { column_x: 'year', type: 'date', sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: 10 },
      y_axis: { label: null, unit: '€', unit_position: 'suffix', min: 0, max: null },
      series: [{ type: 'histogram', column_y: 'amount', aggregate_y: null, resource_id: 'res-1', column_x_name_override: null, filters: filter }],
      ...overrides,
    },
  } as ChartDraft
}

const create = (chart = makeChart()): ChartToolResult => ({ toolCallId: 't', kind: 'create', chart })
const update = (patch: Extract<ChartToolResult, { kind: 'update' }>['patch']): ChartToolResult => ({ toolCallId: 't', kind: 'update', patch })

describe('applyChartToolResult', () => {
  it('patches only the given fields on update', () => {
    const form = makeForm()
    applyChartToolResult(form, update({ title: 'Patched', content: { y_axis: { unit: '%', max: null } } }))
    expect(form.title).toBe('Patched')
    expect(form.description).toBe('Old description')
    expect(form.chart_type).toBe('line')
    expect(form.series[0]!.type).toBe('line')
    expect(form.y_axis).toEqual({ label: 'old label', min: 1, max: null, unit: '%', unit_position: 'prefix' })
    expect(form.x_axis.column_x).toBe('a')
    applyChartToolResult(form, update({ content: { y_axis: { label: null, unit: null } } }))
    expect(form.y_axis.label).toBe('')
    expect(form.y_axis.unit).toBe('')
  })

  it('sets the series types by position and the form type from the first series', () => {
    const form = makeForm()
    form.series.push({ ...form.series[0]!, column_y: 'second' }, { ...form.series[0]!, column_y: 'third' })
    applyChartToolResult(form, update({ content: { series: [{}, { type: 'histogram' }, { type: 'histogram' }] } }))
    expect(form.series.map(serie => serie.type)).toEqual(['line', 'histogram', 'histogram'])
    expect(form.chart_type).toBe('line')
    applyChartToolResult(form, update({ content: { series: [{ type: 'histogram' }] } }))
    expect(form.series.map(serie => serie.type)).toEqual(['histogram', 'histogram', 'histogram'])
    expect(form.chart_type).toBe('histogram')
  })

  // The conversion itself is tested with chartDraftToForm (charts.spec.ts).
  it('replaces the content on create, but not the owner, privacy and extras', () => {
    const form = makeForm()
    applyChartToolResult(form, create())
    expect(form.title).toBe('New')
    expect(form.series[0]!.resource_id).toBe('res-1')
    expect(form.owned).toEqual({ owner: 'user-1', organization: null })
    expect(form.private).toBe(true)
    expect(form.extras).toEqual({ keep: 'me' })
  })
})
