<template>
  <!-- Label and figure on the same baseline: Marianne and Geist Mono do not sit at the same
       height in a box, so centering them leaves the figure higher. The icons stay centered. -->
  <span class="flex items-baseline gap-1.5 text-xs text-gray-plain">
    <RiLoader5Line
      v-if="isRefreshing"
      class="size-3 self-center text-new-primary animate-spin"
      aria-hidden="true"
    />
    <RiLayoutRowLine
      v-else
      class="size-3 self-center text-mention-grey"
      aria-hidden="true"
    />
    <span class="font-bold hidden md:inline">{{ t('Lignes') }}</span>
    <!-- The count stays in place while refreshing: the spinner already says it is
         stale, and swapping it for a word of another width would shift the whole
         toolbar on every search. -->
    <span
      data-testid="row-count"
      class="font-mono tabular-nums"
    >{{ (tableData?.meta.total ?? 0).toLocaleString(locale) }} / {{ totalLines.toLocaleString(locale) }}</span>
  </span>
</template>

<script setup lang="ts">
import { RiLayoutRowLine, RiLoader5Line } from '@remixicon/vue'
import { useTranslation } from '../../composables/useTranslation'
import { useTabularContext } from './useTabularContext'

const { t, locale } = useTranslation()
const { tableData, totalLines, isRefreshing } = useTabularContext()
</script>
