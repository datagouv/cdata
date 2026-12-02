<template>
  <span class="technical-value">
    <AppLink
      v-if="href"
      :to="href"
      class="technical-value__link"
      :title="value"
    >
      <code><span class="technical-value__text">{{ value }}</span></code>
    </AppLink>
    <CopyButton
      v-if="href && label"
      class="technical-value__copy"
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
      <code :title="value"><span class="technical-value__text">{{ value }}</span></code>
    </CopyButton>
    <code
      v-else-if="!href"
      class="technical-value__plain"
      :title="value"
    ><span class="technical-value__text">{{ value }}</span></code>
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
  // Without a label, no copy button: only for values that are read or followed, not reused
  // elsewhere (see the best practices of /design/metadata).
  label?: string
  copiedLabel?: string
}>()
</script>

<style scoped>
.technical-value {
  display: flex;
  align-items: center;
  gap: calc(var(--spacing) * 1);
  width: fit-content;
  max-width: 100%;
  min-width: 0;
  white-space: nowrap;
}
.technical-value__link,
.technical-value__link:visited {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  color: var(--color-gray-title);
  font-family: var(--font-mono);
  font-size: var(--text-technical);
  line-height: var(--text-technical--line-height);
  font-weight: 400;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  background-image: none;
  --underline-img: none;
}
.technical-value__link:hover,
.technical-value__link:active,
.technical-value__link:focus-visible {
  color: var(--color-new-primary);
}
.technical-value__link:focus-visible {
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
}
.technical-value__plain {
  color: var(--color-gray-title);
  font-family: var(--font-mono);
  font-size: var(--text-technical);
  line-height: var(--text-technical--line-height);
}
.technical-value code {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}
.technical-value__text {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Next to a link, the copy button appears with the pointer or the keyboard, like the `reveal` variant.
   The class lands on CopyButton's inner button (inheritAttrs: false), hence :deep. */
@media (hover: hover) {
  .technical-value :deep(.technical-value__copy) {
    opacity: 0;
    transition: opacity 150ms ease-in-out, background-color 150ms ease-in-out, color 150ms ease-in-out;
  }
  .technical-value:hover :deep(.technical-value__copy),
  .technical-value:focus-within :deep(.technical-value__copy),
  .technical-value :deep(.technical-value__copy[data-copied="true"]) {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .technical-value :deep(.technical-value__copy) {
    transition: none;
  }
}
</style>
