<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/chart-page">
        {{ $t('Page d’un graphique') }}
      </BreadcrumbItem>
    </Breadcrumb>

    <h1 class="mb-1">
      Page d’un graphique
    </h1>
    <p class="text-gray-medium mb-6 max-w-3xl">
      La page publique d’un graphique sert de référence : on consulte surtout le graphique ailleurs,
      intégré dans un jeu de données ou une page éditoriale. La carte du graphique est autoporteuse
      (titre, description, source, copie et plein écran) et reste la même partout. La page ajoute
      les données utilisées, le code d’intégration et les métadonnées.
    </p>
    <p class="text-gray-medium text-sm mb-8 max-w-3xl">
      Exemple : un vrai graphique du site de démonstration, attribué ici à l’Assemblée nationale
      et doté d’une description longue pour montrer le « Voir plus ».
    </p>

    <div class="-mx-4 border-y border-gray-default bg-white">
      <ChartPage
        v-if="chart"
        :chart
        :sources
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Chart, Organization } from '@datagouv/components-next'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ChartPage from '~/components/Charts/ChartPage.vue'
import { useChartSources } from '~/composables/useChartSources'

const { data: demoChart } = await useAPI<Chart>('/api/1/visualizations/6b12d3f154897ee1715fb1cc/')
const { data: organization } = await useAPI<Organization>('/api/1/organizations/assemblee-nationale/')

const chart = computed<Chart | null>(() => {
  if (!demoChart.value) return null
  const owned = organization.value ? { organization: organization.value, owner: null } : {}
  return {
    ...demoChart.value,
    ...owned,
    description: 'Répartition des 577 députés de la XVIIe législature selon leur sexe, d’après le Répertoire national des élus. Le graphique compte une ligne par député en exercice à la date de mise à jour du répertoire : un député remplacé en cours de mandat n’apparaît plus, son suppléant le remplace. Les données sont mises à jour par le ministère de l’Intérieur à chaque modification du répertoire.',
    metrics: { views: 1284 },
    permissions: { ...demoChart.value.permissions, edit: false },
  } as Chart
})

const { data: sources } = await useChartSources(chart)

useSeoMeta({ title: 'Page d’un graphique | Système de design', robots: 'noindex' })
</script>
