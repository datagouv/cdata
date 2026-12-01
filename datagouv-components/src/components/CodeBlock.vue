<script setup lang="ts">
import { computed } from 'vue'
import { useTranslation } from '../composables/useTranslation'
import CopyButton from './CopyButton.vue'

const props = withDefaults(defineProps<{
  code: string
  language?: string
  label?: string
  copiedLabel?: string
}>(), {
  language: 'CODE',
  label: '',
  copiedLabel: '',
})

const { t } = useTranslation()
const visibleCopyLabel = computed(() => props.label || t('Copier'))
const visibleCopiedLabel = computed(() => props.copiedLabel || t('Copié'))
</script>

<template>
  <div class="code-block">
    <div class="code-block__toolbar">
      <span class="code-block__language">{{ language }}</span>
      <CopyButton
        class="code-block__copy"
        variant="icon"
        :tooltip="false"
        :label="visibleCopyLabel"
        :copied-label="visibleCopiedLabel"
        :text="code"
      />
    </div>
    <pre
      class="code-block__code"
      tabindex="0"
    ><code>{{ code }}</code></pre>
  </div>
</template>

<style scoped>
.code-block {
  width: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-gray-default);
  border-radius: 2px;
  background: white;
}
.code-block__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: calc(var(--spacing) * 8);
  padding-inline: calc(var(--spacing) * 2.5) calc(var(--spacing) * 0.5);
  border-bottom: 1px solid var(--color-gray-default);
}
.code-block__language {
  color: var(--color-gray-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: calc(var(--spacing) * 4.5);
  text-transform: uppercase;
}
.code-block__code {
  box-sizing: border-box;
  max-height: 176px;
  margin: 0;
  padding: calc(var(--spacing) * 2.5) calc(var(--spacing) * 3);
  overflow: auto;
  background: transparent;
  color: var(--color-gray-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: calc(var(--spacing) * 5);
  white-space: pre;
}
.code-block__code code {
  color: inherit;
  font: inherit;
}
.code-block__code:focus-visible {
  outline: 2px solid var(--color-new-focus);
  outline-offset: -2px;
}
</style>
