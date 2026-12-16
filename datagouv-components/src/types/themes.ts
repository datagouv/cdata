// A `dcat:theme`-like structural theme, as exposed by the udata API:
// `{ uri, label?, scheme?: { uri?, label? } }`.
// `uri` is required by the contract: a theme without one is dropped before it
// reaches the UI, so the component can trust it.
// Known concepts (INSPIRE, EU HVD categories) come back enriched with their
// label and scheme; custom themes carry whatever the producer provided.

export type ThemeScheme = {
  uri?: string | null
  label?: string | null
}

export type Theme = {
  uri: string
  label?: string | null
  scheme?: ThemeScheme | null
}
