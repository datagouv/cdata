<!-- PROTOTYPE pages-playlists : onglet « Playlists » de la page d’organisation (P3.1, RG-5). -->
<template>
  <div>
    <p class="text-sm font-bold mb-4">
      {{ $t('{n} playlists | {n} playlist | {n} playlists', playlists.length) }}
    </p>
    <p
      v-if="!playlists.length"
      class="fr-text--sm text-gray-medium"
    >
      {{ $t('Cette organisation n’a pas encore publié de playlist.') }}
    </p>
    <ul
      v-else
      class="space-y-4 p-0 list-none"
    >
      <li
        v-for="playlist in playlists"
        :key="playlist.id"
        class="p-0"
      >
        <TopicCard
          :topic="playlist"
          :topic-url="playlist.page"
          :show-logo="false"
        />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { TopicCard, type Organization } from '@datagouv/components-next'
import { usePrototypeStore } from '~/prototype/store'
import { playlistAsTopic } from '~/prototype/topicCard'
import type { PlaylistElementClass } from '~/prototype/types'

const props = defineProps<{
  organization: Organization
}>()

const store = usePrototypeStore()

// Vue visiteur : playlists publiées seulement, la plus récente d’abord (RG-5)
const isHidden = (cls: PlaylistElementClass, id: string) => ['deleted', 'private'].includes(store.forcedAvailability(cls, id) ?? '')
const playlists = computed(() => store.listPlaylists(props.organization.id).map(p => playlistAsTopic(p, props.organization, isHidden)))
</script>
