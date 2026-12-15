<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/">
        {{ $t('Accueil') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ $t('Visualisations') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ $t('Édition') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <LoadingBlock
      v-slot="{ data: visualization }"
      :status
      :data="loadedVisualization"
    >
      <template v-if="isChart(visualization) || isIndicator(visualization)">
        <VisualizationEditor
          v-if="drafts"
          v-model="drafts"
          :initial-visualization="visualization"
        />
      </template>
      <BlankState
        v-else
        data-testid="visualization-unsupported"
        :icon="RiErrorWarningLine"
        :title="t('Ce type de visualisation ne peut pas encore être modifié')"
        :description="visualizationTypeLabel(visualization, t)"
      >
        <template #actions>
          <BrandedButton
            color="secondary"
            href="/admin/site/visualizations"
          >
            {{ t('Retour aux visualisations') }}
          </BrandedButton>
        </template>
      </BlankState>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import type { Visualization } from '@datagouv/components-next'
import { BlankState, BrandedButton, isChart, isIndicator, LoadingBlock, visualizationTypeLabel } from '@datagouv/components-next'
import { RiErrorWarningLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import VisualizationEditor from '~/components/Visualizations/VisualizationEditor.vue'
import { draftsFrom } from '~/utils/visualizationDrafts'
import type { VisualizationDrafts } from '~/utils/visualizationDrafts'

const route = useRoute()
const { t } = useTranslation()

const id = route.params.id as string

const { data: loadedVisualization, status } = await useAPI<Visualization>(`/api/1/visualizations/${id}/`, { lazy: true, server: false })

const drafts = ref<VisualizationDrafts | null>(null)
// On the loaded visualization only: t is reactive, and translations arriving late would drop the unsaved edits.
watch(loadedVisualization, (visualization) => {
  if (visualization && (isChart(visualization) || isIndicator(visualization))) drafts.value = draftsFrom(visualization, t)
}, { immediate: true })
</script>
