<template>
  <div class="container pb-12">
    <div class="mt-4 flex gap-4 flex-wrap md:flex-nowrap items-center justify-between">
      <Breadcrumb class="md:my-0">
        <BreadcrumbItem to="/">
          {{ $t('Accueil') }}
        </BreadcrumbItem>
        <!-- No public list of charts yet: the level is shown, not linked. -->
        <BreadcrumbItem>
          {{ $t('Graphiques') }}
        </BreadcrumbItem>
        <BreadcrumbItem>
          {{ chart.title }}
        </BreadcrumbItem>
      </Breadcrumb>
      <BrandedButton
        v-if="chart.permissions.edit"
        :href="`/admin/beta/charts/${chart.id}`"
        :icon="RiPencilLine"
        color="secondary"
        size="xs"
      >
        {{ $t('Modifier') }}
      </BrandedButton>
    </div>

    <!-- The chart needs width: the sidebar moves to the side only on large screens. -->
    <div class="mt-6 flex flex-col gap-10 lg:flex-row lg:items-start">
      <div class="flex-1 min-w-0 space-y-10">
        <div>
          <div
            v-if="getChartStatus(chart) !== 'public'"
            class="mb-2"
          >
            <ChartBadge :chart />
          </div>
          <ChartFrame
            :chart
            :sources
            title-tag="h1"
          />
        </div>

        <section v-if="sources.length">
          <h2 class="m-0 mb-4 text-sm/5 font-medium uppercase text-gray-title">
            {{ $t('Données utilisées') }}
          </h2>
          <div class="space-y-4">
            <template
              v-for="source in sources"
              :key="source.resource.id"
            >
              <DatasetCardLg
                v-if="source.dataset"
                :dataset="source.dataset"
                :show-description="false"
                class="m-0 min-w-0"
              />
            </template>
          </div>
        </section>

        <ChartEmbedSection :chart />
      </div>
      <!-- On small screens the metadata comes first, then the chart. -->
      <ChartSidebar
        class="order-first shrink-0 lg:order-none lg:w-[384px]"
        :chart
        :sources
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, ChartBadge, getChartStatus, type Chart } from '@datagouv/components-next'
import { RiPencilLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ChartEmbedSection from '~/components/Charts/ChartEmbedSection.vue'
import ChartFrame from '~/components/Charts/ChartFrame.vue'
import ChartSidebar from '~/components/Charts/ChartSidebar.vue'
import type { ChartSource } from '~/composables/useChartSources'

// Body of a chart page. Also shown on /design/chart-page: the design page and the chart
// pages render this same component, so they cannot drift apart.
defineProps<{
  chart: Chart
  sources: Array<ChartSource>
}>()
</script>
