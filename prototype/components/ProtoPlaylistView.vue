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

    <ProtoPlaylistElements :playlist />
  </article>
</template>

<script setup lang="ts">
import { FormattedDate, MarkdownViewer, TranslationT } from '@datagouv/components-next'
import ProtoPlaylistElements from '~/prototype/components/ProtoPlaylistElements.vue'
import type { Playlist } from '~/prototype/types'

defineProps<{
  playlist: Playlist
}>()
</script>
