<template>
  <!-- The missing items are listed only on request (`hide-warnings` false), the details being
       in the toggletip. -->
  <div class="grid gap-2">
    <QualityToggletip :score="quality.score">
      <DatasetQualityTooltipContent :quality />
    </QualityToggletip>
    <template v-if="!hideWarnings">
      <ul class="m-0 grid list-none gap-1 p-0 [&>li]:p-0">
        <QualityItemWarning
          :quality-item="quality.dataset_description_quality"
          :message="t('Description des données non renseignée')"
        />
        <QualityItemWarning
          :quality-item="quality.resources_documentation"
          :message="t('Documentation des fichiers manquante')"
        />
        <QualityItemWarning
          :quality-item="quality.license"
          :message="t('Licence non renseignée')"
        />
        <QualityItemWarning
          :quality-item="quality.update_frequency && quality.update_fulfilled_in_time"
          :message="quality.update_frequency ? t('Fréquence de mise à jour non respectée') : t('Fréquence de mise à jour non renseignée')"
        />
        <QualityItemWarning
          :quality-item="quality.has_open_format"
          :message="t('Formats de fichiers non standards')"
        />
        <QualityItemWarning
          :quality-item="quality.temporal_coverage"
          :message="t('Couverture temporelle non renseignée')"
        />
        <QualityItemWarning
          :quality-item="quality.spatial"
          :message="t('Couverture spatiale non renseignée')"
        />
        <QualityItemWarning
          :quality-item="quality.all_resources_available"
          :message="t('Certains fichiers ne sont pas disponibles')"
        />
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { Quality } from '../types/datasets'
import QualityItemWarning from './QualityItemWarning.vue'
import QualityToggletip from './QualityToggletip.vue'
import DatasetQualityTooltipContent from './DatasetQualityTooltipContent.vue'
import { useTranslation } from '../composables/useTranslation'

withDefaults(defineProps<{
  quality: Quality
  hideWarnings?: boolean
}>(), {
  hideWarnings: true,
})

const { t } = useTranslation()
</script>
