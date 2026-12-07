<template>
  <!-- Same display and behaviour for datasets and dataservices: the information icon and the
       label, then the full-width score, the details being in the toggletip (default slot). -->
  <Toggletip
    :styled-button="false"
    button-class="grid w-full gap-1.5 rounded-sm p-1.5 -m-1.5 border-transparent -outline-offset-2 text-left transition-colors hover:bg-gray-some"
    :button-props="{ title: t('Qualité des métadonnées') }"
  >
    <span class="flex items-center gap-1">
      <RiInformationLine
        class="size-4 shrink-0 text-gray-secondary"
        aria-hidden="true"
      />
      <span class="text-sm/5 font-normal text-gray-secondary">{{ t('Qualité des métadonnées') }}</span>
    </span>
    <QualityScore
      :score
      class="w-full"
    />
    <template #toggletip>
      <slot />
    </template>
  </Toggletip>
</template>

<script setup lang="ts">
import { RiInformationLine } from '@remixicon/vue'
import { useTranslation } from '../composables/useTranslation'
import QualityScore from './QualityScore.vue'
import Toggletip from './Toggletip.vue'

defineProps<{
  score: number
}>()

const { t } = useTranslation()
</script>
