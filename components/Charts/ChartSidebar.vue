<template>
  <dl class="w-full min-w-0 space-y-4 pl-0">
    <div>
      <DescriptionListTerm>{{ $t('Producteur') }}</DescriptionListTerm>
      <DescriptionListDetails>
        <OrganizationOwner
          v-if="chart.organization"
          :organization="chart.organization"
          as="h2"
          name-size="base"
          name-color="text-gray-title"
        />
        <UserOwner
          v-else-if="chart.owner"
          :user="chart.owner"
        />
      </DescriptionListDetails>
    </div>
    <div>
      <DescriptionListTerm>{{ $t('Données mises à jour') }}</DescriptionListTerm>
      <DescriptionListDetails>
        <FormattedDate
          v-if="dataUpdatedAt"
          :date="dataUpdatedAt"
        />
        <MetadataEmptyValue v-else />
      </DescriptionListDetails>
    </div>
    <div>
      <DescriptionListTerm>{{ $t('Graphique modifié') }}</DescriptionListTerm>
      <DescriptionListDetails>
        <FormattedDate :date="chart.last_modified" />
      </DescriptionListDetails>
    </div>
    <div>
      <DescriptionListTerm>{{ $t('Vues') }}</DescriptionListTerm>
      <DescriptionListDetails class="tabular-nums">
        {{ chart.metrics.views.toLocaleString(locale) }}
      </DescriptionListDetails>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { DescriptionListDetails, DescriptionListTerm, FormattedDate, MetadataEmptyValue, useTranslation, type Chart } from '@datagouv/components-next'
import OrganizationOwner from '~/components/OrganizationOwner.vue'
import UserOwner from '~/components/UserOwner.vue'
import { oldestUpdate, type ChartSource } from '~/composables/useChartSources'

// Side metadata of a chart page: who made it and how fresh it is. The data it reads has its
// own section, under the chart.
const props = defineProps<{
  chart: Chart
  sources: Array<ChartSource>
}>()

const { locale } = useTranslation()

const dataUpdatedAt = computed(() => oldestUpdate(props.sources))
</script>
