<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/explorer">
        Explorateur de ressources
      </BreadcrumbItem>
    </Breadcrumb>
    <h1 class="mb-1">
      Explorateur de ressources
    </h1>
    <p class="mb-6 max-w-3xl text-gray-medium">
      L'explorateur affiche les fichiers d'un jeu de données : la liste des ressources à gauche,
      l'aperçu de la ressource choisie à droite, en onglets. Les exemples viennent de
      demo.data.gouv.fr.
    </p>

    <nav
      aria-label="Sections de la page"
      class="sticky top-0 z-10 -mx-2 mb-10 flex flex-wrap gap-x-6 gap-y-2 bg-gray-some px-2 py-3 text-sm"
    >
      <a
        v-for="section in SECTIONS"
        :key="section.id"
        :href="`#${section.id}`"
      >{{ section.title }}</a>
    </nav>

    <!-- White panels: the explorer sits on the white dataset page, not on the design
         system's grey background. -->
    <div class="space-y-14 pb-32 [&_section>div]:bg-white">
      <DocSection
        id="hauteur"
        title="Explorateur complet"
        description="La hauteur suit le contenu affiché à droite, avec un minimum de 600 px. Une longue liste de ressources défile dans le panneau au lieu d'allonger la page."
      >
        <div
          class="mb-4 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Jeu de données"
        >
          <BrandedButton
            v-for="option in DATASETS"
            :key="option.slug"
            size="xs"
            :color="option.slug === slug ? 'primary' : 'secondary'"
            :aria-pressed="option.slug === slug"
            @click="selectDataset(option.slug)"
          >
            {{ option.label }}
          </BrandedButton>
        </div>
        <ResourceExplorer
          v-if="dataset"
          :key="dataset.id"
          :dataset
          no-results-image="/illustrations/dataset.svg"
        />
      </DocSection>

      <DocSection
        id="structure"
        title="Structure des données"
        description="L'onglet seul, hors de l'explorateur, sur un fichier CSV analysé : la recherche et les compteurs, la répartition par type, puis une ligne par colonne avec son type, ses valeurs manquantes et distinctes. Une ligne se déplie pour le détail."
      >
        <!-- Client only, as in the explorer: the profile is fetched in the browser. -->
        <ClientOnly>
          <DataStructure
            v-if="structureResource"
            :resource="structureResource"
          />
        </ClientOnly>
      </DocSection>
    </div>
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DocSection from '~/design-system/DocSection.vue'
import { BrandedButton, DataStructure, ResourceExplorer, type Dataset, type DatasetV2 } from '@datagouv/components-next'

const SECTIONS = [
  { id: 'hauteur', title: 'Explorateur complet' },
  { id: 'structure', title: 'Structure des données' },
]

const DATASETS = [
  { slug: 'messages-climat-mensuel', label: '40 ressources' },
  { slug: 'mes-aura-mensuel-no2', label: '16 ressources' },
  { slug: 'repertoire-national-des-elus-1', label: '12 ressources, CSV analysés' },
  { slug: 'lombricomposteurs-decompte-mensuel', label: '2 ressources' },
]

const route = useRoute()
const router = useRouter()
const slug = computed(() => DATASETS.some(d => d.slug === route.query.dataset) ? route.query.dataset as string : DATASETS[0]!.slug)

// The explorer keeps its selection in `resource_id`: drop it with the dataset.
function selectDataset(value: string) {
  router.replace({ query: { dataset: value } })
}

const { data: dataset } = await useAPI<DatasetV2>(() => `/api/2/datasets/${slug.value}/`)

// The répertoire des élus, analysed by the Tabular API: its columns have every kind of value.
const { data: structureDataset } = await useAPI<Dataset>('/api/1/datasets/repertoire-national-des-elus-1/')
const structureResource = computed(() => structureDataset.value?.resources.find(r => r.id === '601ef073-d986-4582-8e1a-ed14dc857fba'))
</script>
