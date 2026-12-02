<template>
  <div class="fr-p-3w bg-white">
    <SimpleBanner
      type="neutral"
      class="mb-4"
    >
      {{ t('Associez tous les jeux de données utilisés : cela aide à comprendre les croisements nécessaires et améliore la visibilité de votre API.') }}
    </SimpleBanner>
    <DatasetsSelect v-model="datasets" />
    <div class="fr-grid-row justify-between">
      <BrandedButton
        color="secondary"
        @click="$emit('previous')"
      >
        {{ t("Précédent") }}
      </BrandedButton>
      <BrandedButton
        :loading
        color="secondary"
        @click="$emit('next')"
      >
        {{ t("Suivant") }}
      </BrandedButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton } from '@datagouv/components-next'
import { SimpleBanner, type Dataset, type DatasetV2 } from '@datagouv/components-next'
import type { DatasetSuggest } from '~/types/types'

defineProps<{
  loading: boolean
}>()

defineEmits<{
  previous: []
  next: []
}>()

const { t } = useTranslation()

const datasets = defineModel<Array<Dataset | DatasetV2 | DatasetSuggest>>({ required: true })
</script>
