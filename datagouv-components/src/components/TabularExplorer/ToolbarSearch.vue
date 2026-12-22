<template>
  <!-- The search field of the explorer's toolbars (Données, Structure des données): what it
       searches is up to the caller. -->
  <label class="flex h-8 w-full max-w-[220px] min-w-0 items-center gap-1 rounded border border-gray-default bg-gray-some px-2">
    <RiSearchLine
      class="size-3.5 shrink-0 text-gray-medium"
      aria-hidden="true"
    />
    <!-- The browser's own cancel cross is hidden: it differs from one browser to the next.
         The design system's cross takes its place. -->
    <input
      v-model="model"
      type="search"
      class="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-gray-medium [&::-webkit-search-cancel-button]:appearance-none"
      :aria-label="label"
      :placeholder="label"
      @keydown.esc="model = ''"
    >
    <button
      v-if="model"
      type="button"
      class="-mr-1 flex size-6 shrink-0 items-center justify-center rounded text-gray-secondary hover:bg-gray-lower hover:text-gray-title focus-visible:outline-2 focus-visible:outline-new-focus"
      :aria-label="t('Effacer la recherche')"
      @click="model = ''"
    >
      <RiCloseLine
        class="size-4"
        aria-hidden="true"
      />
    </button>
  </label>
</template>

<script setup lang="ts">
import { RiCloseLine, RiSearchLine } from '@remixicon/vue'
import { useTranslation } from '../../composables/useTranslation'

defineProps<{
  label: string
}>()

const model = defineModel<string>({ required: true })

const { t } = useTranslation()
</script>
