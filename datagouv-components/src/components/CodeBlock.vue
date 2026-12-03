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
  <div class="w-full min-w-0 overflow-hidden border border-gray-default rounded-xs bg-white">
    <div class="flex items-center justify-between min-h-8 ps-2.5 pe-0.5 border-b border-gray-default">
      <span class="text-gray-secondary font-mono text-xs/4.5 uppercase">{{ language }}</span>
      <CopyButton
        variant="icon"
        :tooltip="false"
        :label="visibleCopyLabel"
        :copied-label="visibleCopiedLabel"
        :text="code"
      />
    </div>
    <pre
      class="max-h-44 m-0 px-3 py-2.5 overflow-auto bg-transparent text-gray-secondary font-mono text-xs/5 whitespace-pre focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-new-focus"
      tabindex="0"
    ><code class="text-inherit [font:inherit]">{{ code }}</code></pre>
  </div>
</template>
