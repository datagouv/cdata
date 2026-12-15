<script setup lang="ts">
import CopyButton from './CopyButton.vue'
import { codeBlockClasses } from '../functions/markdownClasses'

defineProps<{
  code: string
  language: string
  label: string
  copiedLabel: string
}>()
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
    <pre
      class="max-h-44 overflow-auto bg-transparent whitespace-pre"
      :class="codeBlockClasses.pre"
      tabindex="0"
    ><code class="text-inherit [font:inherit]">{{ code }}</code></pre>
  </div>
</template>
