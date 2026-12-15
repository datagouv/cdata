<script setup lang="ts">
import { computed } from 'vue'
import CopyButton from './CopyButton.vue'
import { highlightCode } from '../functions/highlightCode'
import { codeBlockClasses, markdownClasses } from '../functions/markdownClasses'

const props = defineProps<{
  code: string
  language: string
  label: string
  copiedLabel: string
}>()

const highlighted = computed(() => highlightCode(props.code, props.language))
</script>

<template>
  <div
    class="w-full min-w-0"
    :class="codeBlockClasses.box"
  >
    <div :class="codeBlockClasses.header">
      <span :class="codeBlockClasses.language">{{ language }}</span>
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
      :class="codeBlockClasses.pre"
      tabindex="0"
    ><code
      :class="markdownClasses.preCodeHighlighted"
      v-html="highlighted"
    /></pre>
    <!-- eslint-enable vue/no-v-html -->
  </div>
</template>
