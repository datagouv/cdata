<template>
  <ObjectsSelect
    v-model="selectedVisualizations"
    :the-label="$t('la visualisation')"
    :a-label="$t('une visualisation')"
    :this-label="$t('cette visualisation')"
    :suggest="(query) => $api<Array<Visualization>>('/api/1/visualizations/suggest/', { query })"
    :fetch="(id) => $api<Visualization>(`/api/1/visualizations/${id}/`)"
    :object-image-url="(visualization) => visualization.image ?? ''"
    :is-full-object="(visualization) => visualization"
    :match-url="/\/visualizations\/(.+?)\/?$/"
  >
    <template #default="{ object: visualization }">
      <VisualizationCard
        :visualization
        class="w-full"
      />
    </template>
  </ObjectsSelect>
</template>

<script setup lang="ts">
import { VisualizationCard, type Visualization } from '@datagouv/components-next'

const selectedVisualizations = defineModel<Array<Visualization>>({ required: true })
</script>
