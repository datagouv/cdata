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
    <!-- Inert while editing: the bloc is moved by dragging it. A key figure is rendered on the
         server already, its value loading once mounted: only a chart waits for the client. -->
    <IndicatorViewer
      v-if="isIndicator(bloc.visualization)"
      class="min-w-0"
      :class="{ 'pointer-events-none select-none': edit }"
      :indicator="bloc.visualization"
      :title-tag="tag"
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
    <!-- Where the figures come from, at hand without taking the room of the visualization -->
    <AccordionGroup
      class="mt-auto"
      :class="{ 'pointer-events-none select-none': edit }"
      @open="sourcesOpened = true"
    >
      <Accordion
        :id="`visualization-${bloc.id}-sources`"
        :title="$t('Sources et description')"
        :heading="SUB_TAGS[tag]"
      >
        <MarkdownViewer
          class="text-gray-plain"
          :content="bloc.visualization.description"
          no-headings
          size="sm"
        />
        <!-- Loaded once opened, which most readers never do -->
        <VisualizationBlocSource
          v-if="sourcesOpened"
          :visualization="bloc.visualization"
        />
      </Accordion>
    </AccordionGroup>
  </div>
</template>

<script setup lang="ts">
import { getVisualizationStatus, IndicatorViewer, isIndicator, MarkdownViewer, VisualizationBadge } from '@datagouv/components-next'
import VisualizationBlocSource from '~/components/Pages/VisualizationBlocSource.vue'
import type { VisualizationBloc } from '~/types/pages'
import { useBlocTitleTag, type BlocTitleTag } from '~/utils/blocsLayout'

defineProps<{
  edit: boolean
}>()

const bloc = defineModel<VisualizationBloc>({ required: true })

// The charting library is only loaded on the pages showing a chart.
const VisualizationViewer = defineAsyncComponent(() => import('@datagouv/components-next/chart').then(m => m.VisualizationViewer))

const sourcesOpened = ref(false)

const tag = useBlocTitleTag()
// The title of the sources, under that of the bloc
const SUB_TAGS = { h3: 'h4', h5: 'h6' } as const satisfies Record<BlocTitleTag, string>
</script>
