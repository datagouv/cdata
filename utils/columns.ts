import type { buildTypeConfig, ColumnDefinition, ColumnType } from '@datagouv/components-next'
import { RiText } from '@remixicon/vue'
import type { Component } from 'vue'

export function columnTypeIcon(typeConfig: ReturnType<typeof buildTypeConfig>, type: ColumnType): Component {
  return typeConfig[type]?.icon ?? RiText
}

export function columnTypeLabel(typeConfig: ReturnType<typeof buildTypeConfig>, type: ColumnType): string {
  return typeConfig[type]?.label ?? type
}

// While the profile is pending, failed or lacks it, a stored column still shows: it is kept and saved.
export function columnValue(column: string | null, columns: Array<ColumnDefinition>): ColumnDefinition | null {
  if (!column) return null
  return columns.find(option => option.name === column) ?? { name: column, type: 'text' }
}
