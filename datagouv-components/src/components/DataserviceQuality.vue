<template>
  <!-- The missing items are listed only on request (`hide-warnings` false), the details being
       in the toggletip. -->
  <div class="grid gap-2">
    <QualityToggletip :score="quality.score">
      <DataserviceQualityTooltipContent :quality />
    </QualityToggletip>
    <template v-if="!hideWarnings">
      <ul class="m-0 grid list-none gap-1 p-0 [&>li]:p-0">
        <QualityItemWarning
          :quality-item="quality.has_description"
          :message="t('Description non renseignée')"
        />
        <QualityItemWarning
          :quality-item="quality.has_machine_documentation"
          :message="t('Documentation machine (OpenAPI) manquante')"
        />
        <QualityItemWarning
          :quality-item="quality.has_technical_documentation"
          :message="t('Documentation technique manquante')"
        />
        <QualityItemWarning
          :quality-item="quality.has_business_documentation"
          :message="t('Documentation métier manquante')"
        />
        <QualityItemWarning
          :quality-item="quality.has_contact_point"
          :message="t('Point de contact non renseigné')"
        />
        <QualityItemWarning
          :quality-item="quality.has_base_api_url"
          :message="t(`URL de base de l'API non renseignée`)"
        />
        <QualityItemWarning
          :quality-item="quality.availability_documented"
          :message="t('Disponibilité non documentée')"
        />
        <QualityItemWarning
          :quality-item="quality.rate_limiting_documented"
          :message="t(`Limite d'appels non documentée`)"
        />
        <QualityItemWarning
          :quality-item="quality.access_conditions_clear"
          :message="t(`Conditions d'accès non précisées`)"
        />
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { DataserviceQuality } from '../types/dataservices'
import QualityItemWarning from './QualityItemWarning.vue'
import QualityToggletip from './QualityToggletip.vue'
import DataserviceQualityTooltipContent from './DataserviceQualityTooltipContent.vue'
import { useTranslation } from '../composables/useTranslation'

withDefaults(defineProps<{
  quality: DataserviceQuality
  hideWarnings?: boolean
}>(), {
  hideWarnings: true,
})

const { t } = useTranslation()
</script>
