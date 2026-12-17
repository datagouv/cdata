<template>
  <PreviewWrapper
    v-slot="{ data }"
    file-type="JSON"
    :resource="resource"
    :max-size="config.maxJsonPreviewCharSize"
    :load="load"
    :can-edit="canEdit"
  >
    <CodeBlock
      class="code-preview"
      language="json"
      :code="text"
      :label="t('Copier le JSON')"
      :copied-label="t('JSON copié !')"
    >
      <JsonViewer
        :value="data"
        sort
        theme="light"
        :max-depth="3"
        :expand-depth="2"
        :indent-width="2"
      />
    </CodeBlock>
  </PreviewWrapper>
</template>

<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { useComponentsConfig } from '../../config'
import PreviewWrapper from './PreviewWrapper.vue'
import CodeBlock from '../CodeBlock.vue'
import { useTranslation } from '../../composables/useTranslation'
import type { Resource } from '../../types/resources'

const JsonViewer = defineAsyncComponent(() =>
  import('vue3-json-viewer').then((module) => {
    import('vue3-json-viewer/dist/vue3-json-viewer.css')
    return module.JsonViewer
  }),
)

const props = defineProps<{
  resource: Resource
  canEdit?: boolean
}>()

const config = useComponentsConfig()
const { t } = useTranslation()

// What the copy button copies: the file as it is. Serialized back from the parsed value, it
// would lose the precision of big numbers, the decimals of `1.0` and the file's formatting.
const text = ref('')

const load = async () => {
  const response = await fetch(props.resource.url)
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
  text.value = await response.text()
  return JSON.parse(text.value)
}
</script>

<style scoped>
/* The colours of code blocks in Markdown: keys and values in info blue, strings in the
   illustration green, brackets in black. The frame and the font come from CodeBlock.
   Selectors as specific as the library's light theme, which loads after this style. */
.code-preview :deep(.jv-container.jv-light) {
  background: transparent;
  color: var(--color-gray-title);
  font: inherit;
}
.code-preview :deep(.jv-container.jv-light .jv-code) { padding: 0; }
.code-preview :deep(.jv-container.jv-light .jv-key) { color: var(--color-new-info); }
.code-preview :deep(.jv-container.jv-light .jv-item.jv-string) { color: var(--color-new-green-illustration); }
.code-preview :deep(.jv-container.jv-light :is(.jv-item.jv-number, .jv-item.jv-boolean, .jv-item.jv-undefined)) { color: var(--color-new-info); }
.code-preview :deep(.jv-container.jv-light :is(.jv-item.jv-array, .jv-item.jv-object)) { color: var(--color-gray-title); }
.code-preview :deep(.jv-container.jv-light .jv-ellipsis) {
  background: var(--color-gray-active);
  color: var(--color-gray-medium);
}
/* The root gets a second toggle from the library: keep the outer one. */
.code-preview :deep(.jv-push > .jv-toggle) { display: none; }
</style>
