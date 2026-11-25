<template>
  <div class="fr-p-3w bg-white space-y-6">
    <SimpleBanner
      type="success"
    >
      <template #title>
        {{ $t('Votre jeu de données est maintenant créé !') }}
      </template>
      {{ $t('Vous pouvez maintenant le publier ou le sauvegarder en brouillon.') }}
    </SimpleBanner>
    <DatasetCardLg :dataset="publicDataset" />
    <div class="fr-grid-row justify-between">
      <BrandedButton
        v-if="config.public.publishingDatasetFeedbackUrl"
        :href="config.public.publishingDatasetFeedbackUrl"
        :icon="RiLightbulbLine"
        color="tertiary"
        new-tab
      >
        {{ $t('Donnez-nous votre avis sur le parcours de publication') }}
      </BrandedButton>
      <div class="fr-grid-row fr-grid-row--right">
        <BrandedButton
          class="mr-3"
          color="secondary"
          :loading="isLoading"
          @click="submit(true)"
        >
          {{ $t("Sauvegarder le brouillon") }}
        </BrandedButton>
        <BrandedButton
          :loading="isLoading"
          color="primary"
          @click="submit(false)"
        >
          {{ $t("Publier le jeu de données") }}
        </BrandedButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, SimpleBanner } from '@datagouv/components-next'
import type { Dataset, DatasetV2 } from '@datagouv/components-next'
import { RiLightbulbLine } from '@remixicon/vue'

const props = defineProps<{
  dataset: Dataset | DatasetV2
}>()

const publicDataset = computed(() => ({ ...props.dataset, private: false }))

const emit = defineEmits<{
  (e: 'next', asPrivate: boolean): void
}>()

const config = useRuntimeConfig()
const { isLoading } = useLoadingIndicator()

function submit(asPrivate: boolean) {
  emit('next', asPrivate)
};
</script>
