<template>
  <main>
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
      <p class="mt-4 mb-0 max-w-3xl text-lg text-white">
        {{ introduction }}
      </p>
    </HeroBanner>
    <div class="container mt-8 mb-16">
      <div
        v-if="!gristUrl || error"
        class="fr-alert fr-alert--error"
      >
        <p>{{ $t('Le catalogue est momentanément indisponible.') }}</p>
        <BrandedButton
          v-if="gristUrl"
          color="secondary"
          :loading="status === 'pending'"
          @click="refresh()"
        >
          {{ $t('Réessayer') }}
        </BrandedButton>
      </div>
      <template v-else-if="sources?.length">
        <SegmentedControl
          class="mx-auto mb-8 flex-wrap justify-center"
          :aria-label="$t('Filtrer par format')"
          :model-value="selected.value"
          :options="filters"
          @update:model-value="type = $event"
        />
        <p
          class="sr-only"
          role="status"
        >
          {{ $t('{n} sources | {n} source | {n} sources', { n: selected.sources.length }) }}
        </p>
        <div class="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
          <BrandCard
            v-for="source in selected.sources"
            :key="source.id"
            size="medium"
            border
            :title="source.title"
            :description="source.description"
          >
            <template
              v-if="source.url"
              #title
            >
              <a
                :href="source.url"
                target="_blank"
                rel="noopener"
                class="bg-none after:content-none hover:underline"
              >
                {{ source.title }}
                <span class="sr-only"> ({{ $t('nouvel onglet') }})</span>
                <RiExternalLinkLine
                  aria-hidden="true"
                  class="inline size-4"
                />
              </a>
            </template>
            <template #actions>
              <ul class="list-none p-0 m-0">
                <li
                  v-for="{ format, url, status: label } in source.integrations"
                  :key="format"
                  class="flex flex-wrap items-center justify-between gap-1 py-2 border-t border-gray-default last:pb-0"
                >
                  <a
                    :href="url"
                    target="_blank"
                    rel="noopener"
                    class="inline-flex items-center gap-1 bg-none after:content-none text-sm text-new-primary underline underline-offset-4"
                  >
                    {{ formats[format] }}
                    <span class="sr-only"> – {{ source.title }} ({{ $t('nouvel onglet') }})</span>
                    <RiExternalLinkLine
                      aria-hidden="true"
                      class="size-4"
                    />
                  </a>
                  <Badge
                    v-if="label"
                    :tone="label === 'Non officiel' ? 'warning' : 'neutral'"
                  >
                    {{ label }}
                  </Badge>
                </li>
              </ul>
            </template>
          </BrandCard>
        </div>
      </template>
      <p v-else-if="status === 'success'">
        {{ $t('Aucune source disponible pour le moment.') }}
      </p>
      <p v-else>
        {{ $t('Chargement du catalogue…') }}
      </p>
    </div>
  </main>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, SegmentedControl } from '@datagouv/components-next'
import { RiExternalLinkLine } from '@remixicon/vue'
import { useRouteQuery } from '@vueuse/router'
import BrandCard from '~/components/Brand/BrandCard.vue'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import HeroBanner from '~/components/HeroBanner.vue'
import { buildAiCatalog } from '~/utils/ai-catalog'

const { t } = useTranslation()
const title = t('Catalogue des outils IA basés sur des données publiques')
const description = t('Trouvez les outils pour connecter vos assistants et agents IA aux données publiques françaises.')
// The introduction is too long for a meta description, which keeps its own summary.
const introduction = t('Ce catalogue recense les données publiques françaises exploitables par l\'IA : assistants, agents, RAG, fine-tuning, etc. Pour chaque source de référence (data.gouv.fr, Légifrance, service-public.fr, Parlement, CNIL…), le catalogue liste les formats de consommation disponibles : serveur MCP, CLI, skill, collection vectorisée. Chaque format est accompagné de son statut (officiel, tiers, en cours de développement, indisponible), d\'un lien direct vers la ressource et, quand il existe, d\'un tutoriel d\'intégration. Vous voyez directement les données disponibles et comment les brancher.')
useSeoMeta({ title, description })
useNoindexWhenFiltered()
defineOgImage('MainPage.takumi', { title, uri: '/outils-ia' })

const formats = {
  mcp: t('Serveur MCP'),
  skill: t('Skill'),
  cli: t('CLI'),
  rag: t('RAG'),
}

const { aiCatalogGristBaseUrl, aiCatalogGristTable } = useRuntimeConfig().public
const gristUrl = aiCatalogGristBaseUrl && aiCatalogGristTable
  ? `${aiCatalogGristBaseUrl}/tables/${aiCatalogGristTable}/records`
  : ''
const { data: sources, status, error, refresh } = await useFetch(gristUrl, {
  immediate: !!gristUrl,
  transform: buildAiCatalog,
  timeout: 5000,
  retry: 0,
})
const type = useRouteQuery<string>('type', '', { mode: 'push' })
const filters = computed(() => {
  const all = sources.value ?? []
  return [
    { value: '', label: t('Tous'), sources: all },
    ...Object.entries(formats).map(([value, label]) => ({
      value,
      label,
      sources: all.filter(source => source.integrations.some(item => item.format === value)),
    })).filter(filter => filter.sources.length),
  ].map(filter => ({ ...filter, label: `${filter.label} (${filter.sources.length})` }))
})
const selected = computed(() => filters.value.find(filter => filter.value === type.value) ?? filters.value[0])
</script>
