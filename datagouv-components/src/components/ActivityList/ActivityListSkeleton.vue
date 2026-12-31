<template>
  <!-- Mirrors the list: a month and its rule, then entries of an avatar, a sentence of
       varying length and, for some, a line of detail. Shaped like what comes, it keeps
       the page from jumping when the list arrives, where a spinner leaves a blank. -->
  <div
    class="animate-pulse-placeholder"
    role="status"
    :aria-label="t('Chargement des activités…')"
  >
    <div class="flex items-center gap-x-4 mb-4">
      <div class="h-3 w-28 rounded bg-gray-200" />
      <div class="h-px flex-1 bg-gray-default" />
    </div>
    <div class="space-y-6">
      <div
        v-for="(entry, index) in ENTRIES"
        :key="index"
      >
        <div class="flex h-6 items-center gap-2">
          <div class="size-4 flex-none rounded-full bg-gray-200" />
          <div
            class="h-3 rounded bg-gray-200"
            :style="{ width: entry.sentence }"
          />
        </div>
        <div
          v-if="entry.detail"
          class="ml-6 mt-1 flex h-[22px] items-center"
        >
          <div
            class="h-2.5 rounded bg-gray-200"
            :style="{ width: entry.detail }"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslation } from '../../composables/useTranslation'

const { t } = useTranslation()

const ENTRIES = [
  { sentence: '70%', detail: '45%' },
  { sentence: '55%', detail: null },
  { sentence: '80%', detail: '35%' },
  { sentence: '50%', detail: null },
  { sentence: '65%', detail: '40%' },
]
</script>
