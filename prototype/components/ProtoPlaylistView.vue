<template>
  <!-- PROTOTYPE pages-playlists : page publique d’une playlist (P4.3, RG-3, RG-8, RG-16) -->
  <article>
    <NuxtLink
      :to="`/organizations/${playlist.organization.slug}/playlists`"
      class="fr-link fr-icon-arrow-left-line fr-link--icon-left text-sm"
    >
      {{ $t('Toutes les playlists') }}
    </NuxtLink>

    <header class="mt-4 mb-6">
      <p class="text-sm font-bold uppercase text-gray-medium mb-1">
        {{ $t('Playlist') }}
      </p>
      <h2 class="text-2xl font-extrabold mb-2">
        {{ playlist.name }}
      </h2>
      <p class="text-sm text-gray-medium mb-4">
        <TranslationT keypath="Publiée par {organization} · mise à jour le {date}">
          <template #organization>
            <NuxtLink :to="`/organizations/${playlist.organization.slug}`">{{ playlist.organization.name }}</NuxtLink>
          </template>
          <template #date>
            <FormattedDate :date="playlist.last_modified" />
          </template>
        </TranslationT>
      </p>
      <MarkdownViewer
        v-if="playlist.description"
        :content="playlist.description"
        size="md"
      />
    </header>

    <p class="text-sm font-bold mb-4">
      {{ $t('{n} éléments', { n: shown.length }) }}
    </p>

    <!-- CL-5 : tous les éléments indisponibles, la playlist reste affichée -->
    <p
      v-if="!loading && !shown.length"
      class="fr-text--sm text-gray-medium"
    >
      {{ $t('Aucun élément disponible.') }}
    </p>

    <ol class="space-y-4 p-0 list-none">
      <li
        v-for="item in shown"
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
          />
          <DataserviceCard
            v-else-if="item.resolved.class === 'Dataservice'"
            :dataservice="item.resolved.object"
          />
          <ReuseCard
            v-else
            :reuse="item.resolved.object"
            horizontal
          />
        </template>
      </li>
    </ol>
  </article>
</template>

<script setup lang="ts">
import { DataserviceCard, DatasetCard, FormattedDate, MarkdownViewer, ReuseCard, TranslationT } from '@datagouv/components-next'
import { useResolvedElements } from '~/prototype/elements'
import type { Playlist } from '~/prototype/types'

const props = defineProps<{
  playlist: Playlist
}>()

const resolved = useResolvedElements(() => props.playlist.elements)

// Vue visiteur : les éléments indisponibles sont masqués (RG-16, CL-1, CL-2)
const shown = computed(() => resolved.value.filter(item => item.state !== 'unavailable'))
const loading = computed(() => resolved.value.some(item => item.state === 'loading'))
</script>
