import type { Component, ComputedRef, InjectionKey, Ref } from 'vue'
import { inject, provide } from 'vue'
import type {
  ColumnFilters,
  ColumnType,
  SortConfig,
  TabularColumnProfile,
  TabularDataResponse,
  TabularRow,
} from './types'

export type ActiveFilter = {
  column: string
  label: string
}

export type ColumnDisplay = {
  icon: Component
  label: string
  // A format of a public reference detected by csv-detective (commune, SIREN…).
  reference?: boolean
}

// Data + cross-cutting state shared by the tabular explorer's parts (toolbar, header
// filters, table). Provided by <TabularExplorer>, injected by children so they can be
// arranged freely without prop-drilling.
//
// NOT here — kept local to whoever renders it, because nothing else needs it:
//   - column widths / resize, cell popover, mobile row expansion → TabularTable
//   - mobile filter sheet's expanded column → TabularMobileFilters
export type TabularContext = {
  // Data & pagination (the parent owns the fetch, children just render it)
  tableData: Ref<TabularDataResponse | null>
  totalLines: ComputedRef<number>
  allRows: Ref<TabularRow[]>
  hasMore: Ref<boolean>
  loadNextPage: () => Promise<void>
  // A sort / filter / search change is refetching while the previous rows are
  // still on screen.
  isRefreshing: ComputedRef<boolean>

  // Sort & filters
  sort: Ref<SortConfig | null>
  filters: Ref<Record<string, ColumnFilters>>
  activeFilters: ComputedRef<ActiveFilter[]>
  removeFilter: (column: string) => void
  // Back to how the table opened: no filter nor search, the initial sort
  canReset: ComputedRef<boolean>
  reset: () => void

  // Global search across all columns, and whether the toolbar shows its field
  globalSearch: Ref<string>
  searchInput: ComputedRef<boolean>
  // The last request was rejected after a first successful load: the controls stay,
  // the rows are replaced by the error.
  queryFailed: ComputedRef<boolean>
  // CSV export of the rows matching the filters and search
  filteredDownloadUrl: ComputedRef<string>
  hasFilterForColumn: (col: string) => boolean

  // Columns visibility
  allColumns: ComputedRef<string[]>
  visibleColumns: Ref<Set<string>>
  displayedColumns: ComputedRef<string[]>
  hiddenCount: ComputedRef<number>
  toggleColumn: (col: string) => void
  showAllColumns: () => void
  hideAllColumns: () => void
  selectOnlyColumn: (col: string) => void

  // Mobile filter sheet open/close (button lives in the toolbar, sheet elsewhere)
  mobileFilterOpen: Ref<boolean>

  // Column metadata helpers (pure derivations of the profile)
  columnTypesMap: ComputedRef<Record<string, ColumnType>>
  getColumnType: (col: string) => ColumnType
  getColumnProfile: (col: string) => TabularColumnProfile | null
  getColumnDisplay: (col: string) => ColumnDisplay
  getNullPercent: (col: string) => string
  getBooleanCounts: (col: string) => { trueCount: number, falseCount: number }
}

const TABULAR_CONTEXT_KEY: InjectionKey<TabularContext> = Symbol('tabular-context')

export function provideTabularContext(context: TabularContext) {
  provide(TABULAR_CONTEXT_KEY, context)
}

export function useTabularContext(): TabularContext {
  const context = inject(TABULAR_CONTEXT_KEY)
  if (!context) {
    throw new Error('useTabularContext() must be used inside a <TabularExplorer>')
  }
  return context
}
