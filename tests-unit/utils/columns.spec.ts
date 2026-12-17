import { RiHashtag, RiText } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import type { ColumnDefinition, ColumnType, TranslationFunction } from '@datagouv/components-next'
import { buildTypeConfig } from '~/datagouv-components/src/functions/tabular'
import { columnTypeIcon, columnTypeLabel, columnValue } from '~/utils/columns'

const t: TranslationFunction = key => key
const typeConfig = buildTypeConfig(t)
// A type a newer profile could send, which this version does not know.
const unknownType = 'geometry' as ColumnType

describe('columnTypeIcon', () => {
  it('gives the icon of a known type, and the text icon to an unknown one', () => {
    expect(columnTypeIcon(typeConfig, 'number')).toBe(RiHashtag)
    expect(columnTypeIcon(typeConfig, unknownType)).toBe(RiText)
  })
})

describe('columnTypeLabel', () => {
  it('gives the label of a known type, and the raw type to an unknown one', () => {
    expect(columnTypeLabel(typeConfig, 'number')).toBe('Nombre')
    expect(columnTypeLabel(typeConfig, unknownType)).toBe('geometry')
  })
})

describe('columnValue', () => {
  const columns: Array<ColumnDefinition> = [{ name: 'region', type: 'text' }, { name: 'n', type: 'number' }]

  it('shows the column from the resource, a stored column the resource does not list, or none', () => {
    expect(columnValue('n', columns)).toBe(columns[1])
    expect(columnValue('Nombre de logements', [])).toEqual({ name: 'Nombre de logements', type: 'text' })
    expect(columnValue('', columns)).toBeNull()
    expect(columnValue(null, columns)).toBeNull()
  })
})
