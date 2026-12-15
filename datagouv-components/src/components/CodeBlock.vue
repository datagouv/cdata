<script setup lang="ts">
import { computed } from 'vue'
import CopyButton from './CopyButton.vue'
import { highlightCode } from '../functions/highlightCode'

const props = defineProps<{
  code: string
  language: string
  label: string
  copiedLabel: string
}>()

const highlighted = computed(() => highlightCode(props.code, props.language))
</script>

<template>
  <div class="code-block w-full min-w-0">
    <div class="code-header">
      <span>{{ language }}</span>
      <CopyButton
        variant="icon"
        :label
        :copied-label
        :text="code"
      />
    </div>
    <!-- eslint-disable vue/no-v-html -->
    <pre
      class="max-h-44 overflow-auto bg-transparent whitespace-pre"
      tabindex="0"
    ><code
      class="text-gray-title"
      v-html="highlighted"
    /></pre>
    <!-- eslint-enable vue/no-v-html -->
  </div>
</template>
