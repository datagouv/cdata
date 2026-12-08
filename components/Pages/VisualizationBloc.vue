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
    <!-- Inert while editing: the bloc is moved by dragging it -->
    <ClientOnly>
      <VisualizationViewer
        class="min-w-0"
        :class="{ 'pointer-events-none select-none': edit }"
        :visualization="bloc.visualization"
      />
      <template #fallback>
        <div class="h-80 rounded bg-gray-lowest animate-pulse" />
      </template>
    </ClientOnly>
    <MarkdownViewer
      v-if="bloc.visualization.description"
      class="mt-auto text-gray-plain"
      :content="bloc.visualization.description"
      no-headings
      size="sm"
    />
  </div>
</template>

<script setup lang="ts">
import { getVisualizationStatus, isIndicator, MarkdownViewer, VisualizationBadge } from '@datagouv/components-next'
import type { VisualizationBloc } from '~/types/pages'
import { useBlocTitleTag } from '~/utils/blocsLayout'

defineProps<{
  edit: boolean
}>()

const bloc = defineModel<VisualizationBloc>({ required: true })

// The charting library is only loaded on the pages showing a visualization.
const VisualizationViewer = defineAsyncComponent(() => import('@datagouv/components-next/chart').then(m => m.VisualizationViewer))

const tag = useBlocTitleTag()
</script>
