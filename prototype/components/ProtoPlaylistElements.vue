<!-- PROTOTYPE pages-playlists : éléments d’une playlist, par section, vue visiteur (RG-16, CL-5).
     Partagé par la page publique de la playlist et le bloc playlist des pages. -->
<template>
  <div>
    <p class="text-sm font-bold mb-4">
      {{ $t('{n} éléments | {n} élément | {n} éléments', shown.length) }}
    </p>

    <!-- CL-5 : tous les éléments indisponibles, la playlist reste affichée -->
    <p
      v-if="!loading && !shown.length"
      class="fr-text--sm text-gray-medium"
    >
      {{ $t('Aucun élément disponible.') }}
    </p>

    <!-- Sections : titre et description, puis leurs éléments dans l’ordre choisi -->
    <section
      v-for="group in groups"
      :key="group.section?.id ?? 'sans-section'"
      class="mb-10"
    >
      <template v-if="group.section">
        <component
          :is="sectionTag"
          class="text-xl font-bold mb-1"
        >
          {{ group.section.title }}
        </component>
        <MarkdownViewer
          v-if="group.section.description"
          :content="group.section.description"
          size="sm"
          class="mb-4 text-gray-medium"
        />
      </template>
      <ul class="space-y-4 p-0 list-none">
        <li
          v-for="item in group.items"
          :key="item.element.id"
          class="p-0"
        >
          <div
            v-if="item.state === 'loading'"
            class="h-32 bg-gray-lowest animate-pulse"
          />
          <template v-else-if="item.resolved">
            <DatasetCard
              v-if="item.resolved.class === 'Dataset'"
              :dataset="item.resolved.object"
              :title-tag="cardTag"
            />
            <DataserviceCard
              v-else-if="item.resolved.class === 'Dataservice'"
              :dataservice="item.resolved.object"
              :title-tag="cardTag"
            />
            <ReuseCard
              v-else
              :reuse="item.resolved.object"
              :title-tag="cardTag"
              horizontal
            />
          </template>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { DataserviceCard, DatasetCard, MarkdownViewer, ReuseCard } from '@datagouv/components-next'
import { useResolvedElements } from '~/prototype/elements'
import { groupBySection } from '~/prototype/sections'
import type { Playlist } from '~/prototype/types'

const props = withDefaults(defineProps<{
  playlist: Playlist
  // Niveaux de titre : sections, puis cartes, selon la page qui accueille la playlist
  sectionTag?: 'h3' | 'h4'
  cardTag?: 'h3' | 'h4' | 'h5'
}>(), {
  sectionTag: 'h3',
  cardTag: 'h4',
})

const resolved = useResolvedElements(() => props.playlist.elements)

// Vue visiteur : les éléments indisponibles sont masqués (RG-16, CL-1, CL-2)
const shown = computed(() => resolved.value.filter(item => item.state !== 'unavailable'))
const loading = computed(() => resolved.value.some(item => item.state === 'loading'))

// Une section reste affichée tant qu’elle a un élément visible, ou si elle n’a que du texte (écart ecarts.md)
const groups = computed(() => groupBySection(resolved.value, props.playlist.extras.sections ?? [], item => item.element)
  .map(group => ({ ...group, declared: group.items.length, items: group.items.filter(item => item.state !== 'unavailable') }))
  .filter(group => group.items.length || (group.section && !group.declared)))
</script>
