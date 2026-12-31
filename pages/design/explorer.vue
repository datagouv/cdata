<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/explorer">
        {{ $t('Explorateur de ressources') }}
      </BreadcrumbItem>
    </Breadcrumb>

    <h1 class="mb-1">
      Explorateur de ressources
    </h1>
    <p class="text-gray-medium mb-6 max-w-3xl">
      Parcourir les fichiers d'un jeu de données : la liste des ressources à gauche, la ressource
      choisie à droite, en onglets (Données, Structure des données, Description, Métadonnées,
      API selon le format et l'analyse du fichier).
    </p>

    <nav
      aria-label="Sections de la page"
      class="mb-10 flex flex-wrap gap-x-6 gap-y-2 text-sm"
    >
      <a
        v-for="section in sections"
        :key="section.id"
        :href="`#${section.id}`"
      >{{ section.title }}</a>
    </nav>

    <div class="space-y-14">
      <DocSection
        id="principes"
        class="[&>div]:bg-white"
        title="Principes"
        description="Les règles communes aux onglets de l'explorateur, et celles de l'onglet Structure des données."
      >
        <div class="overflow-x-auto">
          <table class="text-sm border-collapse">
            <thead>
              <tr class="text-left text-gray-medium">
                <th class="font-normal pr-6 pb-1 whitespace-nowrap">
                  Élément
                </th>
                <th class="font-normal pb-1">
                  Règle
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="rule in principles"
                :key="rule.name"
                class="border-t border-gray-default align-top"
              >
                <td class="pr-6 py-2 whitespace-nowrap font-medium">
                  {{ rule.name }}
                </td>
                <td class="py-2 min-w-64">
                  {{ rule.rule }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        id="explorateur"
        class="[&>div]:bg-white"
        title="Explorateur"
        description="Sur un jeu de fichiers CSV analysés, ouvrir l'onglet Structure des données. Avec 40 ressources, la liste défile dans son panneau. Le dernier jeu a des fichiers JSON et XML."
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
        class="[&>div]:bg-white"
        title="Structure des données, hors de l'explorateur"
        description="Le même composant dans l'accordéon d'une ressource : il garde ses marges et le cadre de son tableau."
      >
        <!-- Client only, as in the explorer: the profile is fetched in the browser. -->
        <ClientOnly>
          <DataStructure
            v-if="structureResource"
            :resource="structureResource"
          />
        </ClientOnly>
      </DocSection>

      <section
        id="bonnes-pratiques"
        class="scroll-mt-4"
      >
        <h2 class="text-xl font-bold mb-4">
          <a
            href="#bonnes-pratiques"
            class="bg-none text-inherit no-underline hover:underline"
          >Bonnes pratiques</a>
        </h2>
        <ul class="space-y-3 text-sm max-w-3xl list-disc pl-5">
          <li
            v-for="(practice, index) in practices"
            :key="index"
          >
            {{ practice }}
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DocSection from '~/design-system/DocSection.vue'
import { BrandedButton, DataStructure, ResourceExplorer, type Dataset, type DatasetV2 } from '@datagouv/components-next'

const sections = [
  { id: 'principes', title: 'Principes' },
  { id: 'explorateur', title: 'Explorateur' },
  { id: 'structure', title: 'Structure hors de l\'explorateur' },
  { id: 'bonnes-pratiques', title: 'Bonnes pratiques' },
]

const principles = [
  { name: 'Hauteur', rule: 'Suit le contenu de l\'onglet ouvert, avec un minimum de 400 px ; l\'onglet Données fait 600 px. La liste des ressources défile dans son panneau au lieu d\'allonger la page.' },
  { name: 'Largeur', rule: 'Les onglets se mettent en page selon la largeur de leur panneau, pas celle de l\'écran (requêtes de conteneur) : sur une tablette, le panneau ne fait que 380 px.' },
  { name: 'Barre d\'outils', rule: 'La recherche à gauche (220 px au plus), les compteurs à droite. Elle passe à la ligne plutôt que de se chevaucher. Une ligne de plus en dessous pour les filtres actifs ou la répartition par type.' },
  { name: 'Compteurs', rule: 'Icône, libellé en gras, chiffre en Geist Mono, en 12 px gris. Libellé et chiffre sur la même ligne de base, l\'icône centrée.' },
  { name: 'Tableaux', rule: 'Bord à bord dans l\'explorateur, en-têtes de 12 px en gras sur fond gris, lignes centrées verticalement. Barres de défilement toujours visibles (scrollbar-visible).' },
  { name: 'Colonnes du fichier', rule: 'Une ligne par colonne, dans l\'ordre du fichier : nom en Geist Mono, type en label (données de référence en bleu), part de valeurs manquantes, nombre de valeurs distinctes.' },
  { name: 'Valeur non décomptée', rule: 'Un tiret, lu « Non décomptées » par les lecteurs d\'écran, quand l\'analyse n\'a pas compté les valeurs (une revalidation saute les colonnes sans format particulier). Pas de phrase d\'explication dans chaque ligne.' },
  { name: 'Détail d\'une colonne', rule: 'Une ligne ouverte à la fois. Les statistiques sur une ligne (moyenne, écart type, minimum, maximum), puis les valeurs les plus fréquentes ou quelques exemples, toujours au même endroit.' },
  { name: 'Graphique', rule: 'Celui des tableaux de bord de data.gouv.fr : libellé à gauche, barre pleine bleu France à l\'échelle de la plus grande valeur, part à la fin. Les autres valeurs, regroupées, en une ligne de texte.' },
  { name: 'Aperçus JSON et XML', rule: 'Dans le cadre des blocs de code (CodeBlock) : en-tête avec le langage et Copier, code en Geist Mono 12/20 aux couleurs des blocs de code du Markdown. L\'arbre reste dépliable, sur 600 px de haut au plus.' },
]

const practices = [
  'Mettre dans Structure des données ce qui décrit le contenu des colonnes. Ce qui décrit le fichier (taille, encodage, séparateur) va dans Métadonnées.',
  'Montrer la part de valeurs manquantes plutôt que celle des valeurs remplies : c\'est ce qui manque qui compte. Au-delà de 50 %, le chiffre passe en orange.',
  'Ne pas afficher de graphique quand aucune valeur n\'atteint 5 % des lignes : dix barres de 1 % ne disent rien.',
  'Ne pas déplier une ligne qui n\'a rien à montrer : pas de chevron plutôt qu\'un détail vide.',
  'Ouvrir une ligne ne doit pas changer la largeur des colonnes du tableau.',
  'Vérifier chaque onglet à 375 px et dans l\'explorateur sur une tablette : aucun défilement horizontal de la page.',
  'Reprendre la barre d\'outils et les compteurs de l\'onglet Données plutôt qu\'en créer d\'autres.',
]

const DATASETS = [
  { slug: 'repertoire-national-des-elus-1', label: '12 ressources, CSV analysés' },
  { slug: 'messages-climat-mensuel', label: '40 ressources' },
  { slug: 'paris-2024-sites-de-competition', label: 'Fichiers JSON et XML' },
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
