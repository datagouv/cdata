<template>
  <div class="fr-p-3w bg-white">
    <SimpleBanner
      type="neutral"
      class="mb-4"
    >
      {{ t('Associez tous les jeux de données utilisés : cela aide à comprendre les croisements nécessaires et améliore la visibilité de votre réutilisation.') }}
    </SimpleBanner>

    <div class="space-y-16">
      <DatasetsSelect v-model="datasets" />
      <DataservicesSelect v-model="dataservices" />
      <div class="fr-grid-row justify-between">
        <BrandedButton
          color="secondary"
          @click="$emit('previous')"
        >
          {{ t("Précédent") }}
        </BrandedButton>
        <BrandedButton
          color="primary"
          :disabled="!datasets.length && !reuseToApi.length"
          :loading
          @click="$emit('next')"
        >
          {{ t("Suivant") }}
        </BrandedButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, type Dataservice, SimpleBanner, type DatasetV2 } from '@datagouv/components-next'
import type { DatasetSuggest } from '~/types/types'

defineProps<{ loading: boolean }>()

defineEmits<{
  previous: []
  next: []
}>()

const datasets = defineModel<Array<DatasetV2 | DatasetSuggest>>('datasets', { required: true })
const dataservices = defineModel<Array<Dataservice>>('dataservices', { required: true })

const { t } = useTranslation()
</script>
