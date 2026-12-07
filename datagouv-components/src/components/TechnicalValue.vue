<template>
  <span class="group/technical flex items-center gap-1 w-fit max-w-full min-w-0 whitespace-nowrap">
    <AppLink
      v-if="href"
      :to="href"
      :rel
      class="inline-flex items-center min-w-0 max-w-full bg-none text-gray-title visited:text-gray-title font-mono text-technical font-normal underline decoration-1 underline-offset-3 hover:text-new-primary active:text-new-primary focus-visible:text-new-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus"
      :title="value"
    >
      <code :class="codeClasses"><span class="block min-w-0 truncate">{{ value }}</span></code>
    </AppLink>
    <!-- Next to a link, the copy button appears with the pointer or the keyboard, like the `reveal`
         variant. -->
    <CopyButton
      v-if="href && label"
      class="opacity-0 transition-[opacity,background-color,color] duration-150 ease-in-out motion-reduce:transition-none group-hover/technical:opacity-100 group-focus-within/technical:opacity-100 data-[copied=true]:opacity-100 [@media(hover:none)]:opacity-100"
      :text="copyText ?? value"
      :label="label"
      :copied-label="copiedLabel ?? ''"
      variant="icon"
      size="sm"
      :tooltip="false"
    />
    <CopyButton
      v-else-if="!href && label"
      :text="copyText ?? value"
      :label="label"
      :copied-label="copiedLabel ?? ''"
      variant="inline"
    >
      <code
        :class="codeClasses"
        :title="value"
      ><span class="block min-w-0 truncate">{{ value }}</span></code>
    </CopyButton>
    <code
      v-else-if="!href"
      class="inline-flex min-w-0 max-w-full p-0 border-0 rounded-none bg-transparent text-gray-title font-mono text-technical font-normal"
      :title="value"
    ><span class="block min-w-0 truncate">{{ value }}</span></code>
  </span>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import AppLink from './AppLink.vue'
import CopyButton from './CopyButton.vue'

defineProps<{
  value: string
  copyText?: string
  href?: string | RouteLocationRaw | null
  // `ugc nofollow` for a URL typed by a producer.
  rel?: string
  // Without a label, no copy button: only for values that are read or followed, not reused
  // elsewhere (see the best practices of /design/metadata).
  label?: string
  copiedLabel?: string
}>()

// Inside a link or a copy button, the value takes their font and colour.
const codeClasses = 'inline-flex min-w-0 max-w-full p-0 border-0 rounded-none bg-transparent text-inherit [font:inherit]'
</script>
