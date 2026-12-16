<template>
  <PreviewWrapper
    v-slot="{ data }"
    file-type="XML"
    :resource="resource"
    :max-size="config.maxXmlPreviewCharSize"
    :load="load"
    :can-edit="canEdit"
  >
    <CodeBlock
      class="code-preview"
      language="xml"
      :code="(data as string)"
      :label="t('Copier le XML')"
      :copied-label="t('XML copié !')"
    >
      <XmlViewer :xml="(data as string)" />
    </CodeBlock>
  </PreviewWrapper>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useComponentsConfig } from '../../config'
import PreviewWrapper from './PreviewWrapper.vue'
import CodeBlock from '../CodeBlock.vue'
import { useTranslation } from '../../composables/useTranslation'
import type { Resource } from '../../types/resources'
import '../../types/vue3-xml-viewer.d'

const XmlViewer = defineAsyncComponent(() =>
  import('vue3-xml-viewer').then(module => module.default || module.XmlViewer),
)

const props = defineProps<{
  resource: Resource
  canEdit?: boolean
}>()

const config = useComponentsConfig()
const { t } = useTranslation()

const load = async () => {
  const response = await fetch(props.resource.url)
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
  return response.text()
}
</script>

<style scoped>
/* The colours of code blocks in Markdown: tag names in burgundy, attribute names in info blue,
   their values in the illustration green, text in black. The frame and the font come from
   CodeBlock. */
.code-preview {
  --xml-viewer-element-name-color: var(--color-new-brown-illustration);
  --xml-viewer-attribute-name-color: var(--color-new-info);
  --xml-viewer-attribute-value-color: var(--color-new-green-illustration);
  --xml-viewer-quote-color: var(--color-new-green-illustration);
  --xml-viewer-assignment-color: var(--color-gray-secondary);
  --xml-viewer-bracket-color: var(--color-gray-secondary);
  --xml-viewer-element-content-color: var(--color-gray-title);
  --xml-viewer-cdata-content-color: var(--color-gray-title);
  --xml-viewer-remark-content-color: var(--color-gray-medium);
}
.code-preview :deep(.xml-element) {
  font: inherit;
}
.code-preview :deep(.caret) {
  display: inline;
  cursor: pointer;
}
</style>
