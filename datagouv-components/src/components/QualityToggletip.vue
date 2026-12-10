<template>
  <!-- Same display and behaviour for datasets and dataservices: the information icon and the
       label, then the full-width score, the details being in the toggletip (default slot). -->
  <HelpToggletip
    class="text-sm/5 font-normal text-gray-secondary"
    :label="t('Qualité des métadonnées')"
  >
    <QualityScore
      :score
      class="w-full"
    />
    <template #toggletip>
      <slot />
    </template>
  </HelpToggletip>
</template>

<script setup lang="ts">
import { useTranslation } from '../composables/useTranslation'
import HelpToggletip from './HelpToggletip.vue'
import QualityScore from './QualityScore.vue'

defineProps<{
  score: number
}>()

const { t } = useTranslation()
</script>
