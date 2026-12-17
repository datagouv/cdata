<template>
  <ToolbarSearch
    v-model="text"
    :label="t('Rechercher une valeur')"
  />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useComponentsConfig } from '../../config'
import { useDebouncedRef } from '../../composables/useDebouncedRef'
import { useTranslation } from '../../composables/useTranslation'
import ToolbarSearch from './ToolbarSearch.vue'
import { useTabularContext } from './useTabularContext'

const { t } = useTranslation()
const config = useComponentsConfig()
const { globalSearch } = useTabularContext()

// Only typing is debounced: each settled value is a request to the Tabular API.
const text = ref(globalSearch.value)
const { debounced } = useDebouncedRef(text, config.searchDebounce ?? 300)
watch(debounced, (value) => {
  globalSearch.value = value.trim()
})

// Cleared from elsewhere (its chip, "Tout réinitialiser"): the field follows.
watch(globalSearch, (value) => {
  if (value !== text.value.trim()) text.value = value
})
</script>
