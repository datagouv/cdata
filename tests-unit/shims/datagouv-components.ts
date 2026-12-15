// Vitest alias target for '@datagouv/components-next' (see vitest.config.ts).
// Re-exports only what the tested cdata modules import at runtime, from the
// real source files, so tests run the real implementations without loading the
// whole package entry (components, leaflet, chart.js…).
export { accessTypeToApi, accessTypeToForm, defaultAccessTypeForm } from '~/datagouv-components/src/types/access_types'
export { throwOnNever } from '~/datagouv-components/src/functions/never'
export { DESCRIPTION_MIN_LENGTH } from '~/datagouv-components/src/functions/description'
export { getResourceFilesize } from '~/datagouv-components/src/functions/resources'
export { useTranslation } from '~/datagouv-components/src/composables/useTranslation'
export { remarkNoIndentedCode } from '~/datagouv-components/src/functions/markdown'
export { default as MarkdownViewer } from '~/datagouv-components/src/components/MarkdownViewer.vue'
export { chartContentToForm } from '~/datagouv-components/src/functions/charts'
export { isRecord } from '~/datagouv-components/src/functions/tabular'
export { humanJoin } from '~/datagouv-components/src/functions/helpers'
export { isSingleSegment } from '~/datagouv-components/src/functions/pathSegments'
export { default as Tag } from '~/datagouv-components/src/components/Tag.vue'
export { default as Toggletip } from '~/datagouv-components/src/components/Toggletip.vue'
export { default as Listbox } from '~/datagouv-components/src/components/Form/Listbox.vue'
export { default as BrandedButton } from '~/datagouv-components/src/components/BrandedButton.vue'
