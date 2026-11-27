import { describe, expect, it } from 'vitest'
import type { ColumnDefinition } from '@datagouv/components-next'
import { indicatorColumnOptions, indicatorColumnValue, keepIndicatorColumn } from '~/utils/indicators'

const COLUMNS: Array<ColumnDefinition> = [
  { name: '__id', type: 'number' },
  { name: 'region', type: 'text' },
  { name: 'n', type: 'number' },
]

describe('indicatorColumnOptions', () => {
  it('offers numeric columns for a sum and every column for a count', () => {
    expect(indicatorColumnOptions('sum', COLUMNS).map(column => column.name)).toEqual(['n'])
    expect(indicatorColumnOptions('count', COLUMNS).map(column => column.name)).toEqual(['region', 'n'])
  })
})

describe('keepIndicatorColumn', () => {
  it('drops a column that the calculation or the resource does not offer', () => {
    expect(keepIndicatorColumn('region', 'sum', COLUMNS)).toBeNull()
    expect(keepIndicatorColumn('n', 'avg', COLUMNS)).toBe('n')
    expect(keepIndicatorColumn('gone', 'count', COLUMNS)).toBeNull()
  })
})

describe('indicatorColumnValue', () => {
  it('shows the column from the resource, a column the resource does not list, or none', () => {
    expect(indicatorColumnValue('n', COLUMNS)).toBe(COLUMNS[2])
    expect(indicatorColumnValue('Nombre de logements', [])).toEqual({ name: 'Nombre de logements', type: 'text' })
    expect(indicatorColumnValue(null, COLUMNS)).toBeNull()
  })
})
