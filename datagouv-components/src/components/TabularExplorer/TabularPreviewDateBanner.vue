<template>
  <SimpleBanner
    v-if="parsingFinishedAt"
    :type="isStale ? 'warning' : 'neutral'"
    variant="bar"
  >
    <TranslationT
      v-if="isStale"
      keypath="Le fichier source a été mis à jour le {date}. Les données affichées ici peuvent différer de la dernière version."
    >
      <template #date>
        <FormattedDate :date="resource.last_modified" />
      </template>
    </TranslationT>
    <TranslationT
      v-else
      keypath="Aperçu mis à jour le {date}."
    >
      <template #date>
        <FormattedDate :date="parsingFinishedAt" />
      </template>
    </TranslationT>
  </SimpleBanner>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import FormattedDate from '../FormattedDate.vue'
import SimpleBanner from '../SimpleBanner.vue'
import TranslationT from '../TranslationT.vue'
import { getParsingFinishedAt, isParsingStale } from '../../functions/resources'
import type { Resource } from '../../types/resources'

const props = defineProps<{ resource: Resource }>()

const parsingFinishedAt = computed(() => getParsingFinishedAt(props.resource))
const isStale = computed(() => isParsingStale(props.resource))
</script>
