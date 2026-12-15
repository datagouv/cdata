<template>
  <main>
    <!-- Same header as the other sections of the site (Données, API, Réutilisations): HeroBanner. -->
    <HeroBanner color="primary">
      <template #breadcrumb>
        <Breadcrumb>
          <BreadcrumbItem to="/">
            {{ $t('Accueil') }}
          </BreadcrumbItem>
          <BreadcrumbItem>
            {{ title }}
          </BreadcrumbItem>
        </Breadcrumb>
      </template>
      <h1 class="text-white font-extrabold text-4xl md:text-5xl text-balance mb-0">
        {{ title }}
      </h1>
      <p class="mt-4 mb-0 max-w-3xl font-spectral italic text-xl md:text-2xl text-white">
        {{ description }}
      </p>
    </HeroBanner>

    <div class="container mt-8 mb-16">
      <BannerAction
        v-if="!configured || error"
        type="warning"
        :title="$t('Le catalogue est momentanément indisponible')"
      >
        {{ $t('Les outils pour l’IA n’ont pas pu être chargés.') }}
        <template
          v-if="configured"
          #button
        >
          <BrandedButton
            :loading="status === 'pending'"
            @click="refresh()"
          >
            {{ $t('Réessayer') }}
          </BrandedButton>
        </template>
      </BannerAction>

      <!-- Same layout as the search pages (GlobalSearch): the filters in a column at the start, the results beside
           them. Below lg the filters fold under a button, above the results, which keep two columns. -->
      <div
        v-else-if="sources?.length"
        class="grid grid-cols-12"
      >
        <nav
          class="col-span-12 lg:col-span-3"
          :aria-labelledby="filtersTitleId"
        >
          <button
            type="button"
            class="flex w-full items-center justify-between py-3 font-bold border-b border-gray-default lg:hidden"
            :aria-expanded="filtersOpen"
            @click="filtersOpen = !filtersOpen"
          >
            {{ $t('Filtres') }}
            <RiArrowDownSLine
              class="size-4 transition-transform"
              :class="{ 'rotate-180': filtersOpen }"
              aria-hidden="true"
            />
          </button>
          <div
            class="space-y-8 pt-6 lg:pt-0"
            :class="{ 'hidden lg:block': !filtersOpen }"
          >
            <p
              :id="filtersTitleId"
              class="text-sm font-bold leading-tight mb-6 hidden lg:block"
            >
              {{ $t('Filtres') }}
            </p>
            <!-- Each group of filters is titled like a label of the metadata (« Label » of a dataset): the information
                 icon and the title in one button (HelpToggletip), whose panel explains each option. -->
            <div
              role="group"
              :aria-labelledby="formatTitleId"
            >
              <HelpToggletip
                class="flex mb-3 ms-1 text-sm/5 font-medium text-gray-title"
                :label="$t('Format')"
                :button-props="{ id: formatTitleId }"
              >
                <template #toggletip>
                  <section class="flex flex-col gap-3">
                    <p class="m-0 text-sm/[22px] font-semibold text-gray-title">
                      {{ $t('Formats') }}
                    </p>
                    <p class="m-0 text-sm/[22px] text-gray-title">
                      {{ $t('Chaque source propose un ou plusieurs outils pour la relier à un assistant ou à un agent IA.') }}
                    </p>
                    <dl class="m-0 p-0 flex flex-col gap-2 text-sm/[22px] text-gray-title">
                      <div
                        v-for="(label, value) in formatLabels"
                        :key="value"
                      >
                        <dt class="font-medium">
                          {{ $t(label) }}
                        </dt>
                        <dd class="m-0 p-0">
                          {{ $t(formatDescriptions[value]) }}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </template>
              </HelpToggletip>
              <RadioGroup
                :model-value="selectedFormat"
                name="format"
                @update:model-value="format = $event"
              >
                <RadioInput
                  value=""
                  :count="countFor('', selectedStatus)"
                >
                  {{ $t('Tous les formats') }}
                </RadioInput>
                <RadioInput
                  v-for="(label, value) in formatLabels"
                  :key="value"
                  :value
                  :count="countFor(value, selectedStatus)"
                >
                  {{ $t(label) }}
                </RadioInput>
              </RadioGroup>
            </div>
            <!-- The status options show the badge of the cards: the filter is also their legend. -->
            <div
              role="group"
              :aria-labelledby="statusTitleId"
            >
              <HelpToggletip
                class="flex mb-3 ms-1 text-sm/5 font-medium text-gray-title"
                :label="$t('Statut')"
                :button-props="{ id: statusTitleId }"
              >
                <template #toggletip>
                  <section class="flex flex-col gap-3">
                    <p class="m-0 text-sm/[22px] font-semibold text-gray-title">
                      {{ $t('Statuts') }}
                    </p>
                    <p class="m-0 text-sm/[22px] text-gray-title">
                      {{ $t('La couleur et l’icône de chaque outil disent qui le maintient.') }}
                    </p>
                    <dl class="m-0 p-0 flex flex-col gap-2 text-sm/[22px] text-gray-title">
                      <div
                        v-for="item in statuses"
                        :key="item.status"
                      >
                        <dt>
                          <Badge
                            :tone="item.tone"
                            :icon="item.icon"
                            medium
                          >
                            {{ $t(item.status) }}
                          </Badge>
                        </dt>
                        <dd class="m-0 mt-1 p-0">
                          {{ $t(item.description) }}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </template>
              </HelpToggletip>
              <RadioGroup
                :model-value="selectedStatus"
                name="statut"
                @update:model-value="statusFilter = $event"
              >
                <RadioInput
                  value=""
                  :count="countFor(selectedFormat, '')"
                >
                  {{ $t('Tous les statuts') }}
                </RadioInput>
                <RadioInput
                  v-for="item in statuses"
                  :key="item.status"
                  :value="item.status"
                  :count="countFor(selectedFormat, item.status)"
                >
                  <Badge
                    :tone="item.tone"
                    :icon="item.icon"
                    medium
                  >
                    {{ $t(item.status) }}
                  </Badge>
                </RadioInput>
              </RadioGroup>
            </div>
          </div>
        </nav>

        <div class="col-span-12 mt-6 lg:mt-0 lg:col-span-9 lg:pl-8">
          <p
            class="mb-4 text-sm font-bold"
            role="status"
          >
            {{ $t('{n} sources | {n} source | {n} sources', { n: results.length }) }}
          </p>
          <template v-if="results.length">
            <!-- data.gouv.fr comes first, the full width: the catalog is on data.gouv.fr. -->
            <AiCatalogCard
              v-if="featured"
              class="mb-6"
              featured
              :title="featured.title"
              :url="featured.url"
              :description="featured.description"
              :integrations="featured.integrations"
            />
            <div class="grid auto-rows-fr sm:grid-cols-2 xl:grid-cols-3 gap-6">
              <AiCatalogCard
                v-for="source in others"
                :key="source.id"
                :title="source.title"
                :url="source.url"
                :description="source.description"
                :integrations="source.integrations"
              />
            </div>
          </template>
          <div
            v-else
            class="py-8 text-center"
          >
            <p class="text-gray-secondary">
              {{ $t('Aucune source ne correspond à ces filtres.') }}
            </p>
            <BrandedButton
              color="secondary"
              @click="resetFilters()"
            >
              {{ $t('Réinitialiser les filtres') }}
            </BrandedButton>
          </div>
        </div>
      </div>
      <p
        v-else-if="status === 'success'"
        class="py-8 text-center text-gray-secondary"
      >
        {{ $t('Aucune source disponible pour le moment.') }}
      </p>
      <div
        v-else
        class="flex justify-center py-8"
      >
        <AnimatedLoader class="size-24" />
        <span
          class="sr-only"
          role="status"
        >{{ $t('Chargement du catalogue…') }}</span>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { AnimatedLoader, Badge, BannerAction, BrandedButton, HelpToggletip, RadioGroup, RadioInput } from '@datagouv/components-next'
import { RiArrowDownSLine } from '@remixicon/vue'
import { useRouteQuery } from '@vueuse/router'
import AiCatalogCard from '~/components/AiCatalog/AiCatalogCard.vue'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import HeroBanner from '~/components/HeroBanner.vue'
import { buildAiCatalog, formatDescriptions, formatLabels, statuses, type Format } from '~/utils/ai-catalog'

const { t } = useTranslation()
const title = t('Catalogue des outils IA basés sur des données publiques')
const description = t('Trouvez les outils pour connecter vos assistants et agents IA aux données publiques françaises.')
useSeoMeta({ title, description })
useNoindexWhenFiltered()
defineOgImage('MainPage.takumi', { title, uri: '/outils-ia' })

const { aiCatalogGristBaseUrl, aiCatalogGristTable } = useRuntimeConfig().public
const configured = !!(aiCatalogGristBaseUrl && aiCatalogGristTable)
// Read through the server, which caches the Grist table (server/routes/nuxt-api/ai-catalog.get.ts).
const { data: sources, status, error, refresh } = await useFetch('/nuxt-api/ai-catalog', {
  key: 'ai-catalog',
  immediate: configured,
  transform: data => sortSources(buildAiCatalog(data)),
})
type Source = ReturnType<typeof buildAiCatalog>[number]

// Official sources first (a source with at least one official integration), then by title.
function sortSources(list: Source[]) {
  const isOfficial = (source: Source) => source.integrations.some(item => item.status === 'Officiel')
  return list.toSorted((a, b) => Number(isOfficial(b)) - Number(isOfficial(a)) || a.title.localeCompare(b.title, 'fr'))
}

const filtersTitleId = useId()
const formatTitleId = useId()
const statusTitleId = useId()
const filtersOpen = ref(false)

const format = useRouteQuery<string>('type', '', { mode: 'push' })
const statusFilter = useRouteQuery<string>('statut', '', { mode: 'push' })
// An unknown value in the URL counts as no filter.
const selectedFormat = computed(() => (format.value in formatLabels ? format.value : '') as Format | '')
const selectedStatus = computed(() => statuses.some(item => item.status === statusFilter.value) ? statusFilter.value : '')

// A source matches when one of its integrations has the format and the status asked for.
function matching(formatValue: Format | '', statusValue: string) {
  return (sources.value ?? []).filter(source => source.integrations.some(item =>
    (!formatValue || item.format === formatValue) && (!statusValue || item.status === statusValue),
  ))
}
// Each option counts the sources it would show, with the other filter kept.
function countFor(formatValue: Format | '', statusValue: string) {
  return matching(formatValue, statusValue).length
}
const results = computed(() => matching(selectedFormat.value, selectedStatus.value))

function resetFilters() {
  format.value = ''
  statusFilter.value = ''
}

// The source of data.gouv.fr itself: its link is the home page of the site.
const isDataGouv = (source: Source) => !!source.url && new URL(source.url).hostname === 'www.data.gouv.fr' && new URL(source.url).pathname === '/'
const featured = computed(() => results.value.find(isDataGouv))
const others = computed(() => results.value.filter(source => !isDataGouv(source)))
</script>
