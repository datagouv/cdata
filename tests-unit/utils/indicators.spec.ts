import { describe, expect, it } from 'vitest'
import type { ColumnDefinition } from '@datagouv/components-next'
import { keepIndicatorColumn } from '~/utils/indicators'

const COLUMNS: Array<ColumnDefinition> = [
  { name: 'region', type: 'text' },
  { name: 'n', type: 'number' },
]

describe('keepIndicatorColumn', () => {
  it('drops a column that the calculation or the resource does not offer', () => {
    expect(keepIndicatorColumn('region', 'sum', COLUMNS)).toBeNull()
    expect(keepIndicatorColumn('n', 'avg', COLUMNS)).toBe('n')
    expect(keepIndicatorColumn('gone', 'max', COLUMNS)).toBeNull()
  })

  it('drops the column of a count, which counts the rows, even while the columns are unknown', () => {
    expect(keepIndicatorColumn('n', 'count', COLUMNS)).toBeNull()
    expect(keepIndicatorColumn('n', 'count', null)).toBeNull()
  })

  it('keeps the column of another calculation while the columns are unknown', () => {
    expect(keepIndicatorColumn('gone', 'sum', null)).toBe('gone')
  })
})
