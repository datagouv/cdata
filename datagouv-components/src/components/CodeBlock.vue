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
    <!-- A live preview (JSON, XML…) takes the place of the plain text, in the same frame. -->
    <div
      v-if="$slots.default"
      class="max-h-[600px] overflow-auto px-3 py-2.5 text-gray-secondary font-mono text-xs/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-new-focus"
      tabindex="0"
    >
      <slot />
    </div>
    <!-- eslint-disable vue/no-v-html -->
    <pre
      v-else
      class="max-h-44 overflow-auto bg-transparent whitespace-pre"
      tabindex="0"
    ><code
      class="text-gray-title"
      v-html="highlighted"
    /></pre>
    <!-- eslint-enable vue/no-v-html -->
  </div>
</template>
