<template>
  <div class="h-full flex flex-col gap-4 rounded-sm border border-gray-default bg-white p-6">
    <VisualizationBadge
      v-if="getVisualizationStatus(bloc.visualization) !== 'public'"
      class="self-start"
      :visualization="bloc.visualization"
      size="xs"
    />
    <!-- A key figure names itself under its value -->
    <component
      :is="tag"
      v-if="!isIndicator(bloc.visualization)"
      class="mb-0 font-bold text-base leading-normal"
    >
      {{ bloc.visualization.title }}
    </component>
    <!-- The content of a third party: named as on the cards -->
    <ObjectCardOwner
      v-if="bloc.visualization.organization || bloc.visualization.owner"
      :class="{ 'pointer-events-none select-none': edit }"
      :organization="bloc.visualization.organization"
      :owner="bloc.visualization.owner"
    />
    <!-- Inert while editing: the bloc is moved by dragging it. A key figure is rendered on the
         server already, its value loading once mounted: only a chart waits for the client. -->
    <IndicatorViewer
      v-if="isIndicator(bloc.visualization)"
      class="min-w-0"
      :class="{ 'pointer-events-none select-none': edit }"
      :indicator="bloc.visualization"
    />
    <ClientOnly v-else>
      <VisualizationViewer
        class="min-w-0"
        :class="{ 'pointer-events-none select-none': edit }"
        :visualization="bloc.visualization"
      />
      <!-- The height of the loader the chart first shows -->
      <template #fallback>
        <div class="min-h-64 rounded bg-gray-lowest animate-pulse" />
      </template>
    </ClientOnly>
    <ObjectCardShortDescription
      class="mt-auto"
      :text="bloc.visualization.description"
    />
  </div>
</template>

<script setup lang="ts">
import { getVisualizationStatus, IndicatorViewer, isIndicator, ObjectCardOwner, ObjectCardShortDescription, VisualizationBadge } from '@datagouv/components-next'
import type { VisualizationBloc } from '~/types/pages'
import { useBlocTitleTag } from '~/utils/blocsLayout'

defineProps<{
  edit: boolean
}>()

const bloc = defineModel<VisualizationBloc>({ required: true })

// The charting library is only loaded on the pages showing a chart.
const VisualizationViewer = defineAsyncComponent(() => import('@datagouv/components-next/chart').then(m => m.VisualizationViewer))

const tag = useBlocTitleTag()
</script>
