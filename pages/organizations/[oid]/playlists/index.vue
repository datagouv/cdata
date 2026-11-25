<!-- PROTOTYPE pages-playlists : onglet « Pages et playlists » de la page d’organisation (P2.5, P3.1, RG-5).
     Pages en cartes d’articles (PostCard), playlists en cartes de thématiques (TopicCard). -->
<template>
  <div class="space-y-10">
    <section v-if="pages.length">
      <h2 class="text-sm font-bold uppercase mb-4">
        {{ $t('{n} pages | {n} page | {n} pages', pages.length) }}
      </h2>
      <div class="grid md:grid-cols-2 gap-5">
        <PostCard
          v-for="page in pages"
          :key="page.id"
          :post="page"
          class="border border-gray-default"
        />
      </div>
    </section>

    <!-- L’onglet n’apparaît qu’avec au moins une page ou une playlist publiée : une partie vide est masquée -->
    <p
      v-if="!pages.length && !playlists.length"
      class="fr-text--sm text-gray-medium"
    >
      {{ $t('Cette organisation n’a pas encore publié de page ni de playlist.') }}
    </p>

    <section v-if="playlists.length">
      <h2 class="text-sm font-bold uppercase mb-4">
        {{ $t('{n} playlists | {n} playlist | {n} playlists', playlists.length) }}
      </h2>
      <ul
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
    </section>
  </div>
</template>

<script setup lang="ts">
import { TopicCard, type Organization } from '@datagouv/components-next'
import PostCard from '~/components/Post/card.vue'
import { usePrototypeStore } from '~/prototype/store'
import { playlistAsTopic } from '~/prototype/topicCard'
import type { PlaylistElementClass } from '~/prototype/types'
import type { Post } from '~/types/posts'

const props = defineProps<{
  organization: Organization
}>()

const store = usePrototypeStore()

// Vue visiteur : contenus publiés seulement, le plus récent d’abord (RG-5)
const isHidden = (cls: PlaylistElementClass, id: string) => ['deleted', 'private'].includes(store.forcedAvailability(cls, id) ?? '')
const playlists = computed(() => store.listPlaylists(props.organization.id).map(p => playlistAsTopic(p, props.organization, isHidden)))

// Une page d’organisation a la forme d’un Post : PostCard lit son titre, son adresse et sa date de publication
const pages = computed(() => store.listPages(props.organization.id).map(page => ({
  ...page,
  page: `/organizations/${props.organization.slug}/pages/${page.slug}`,
  image: null,
}) as unknown as Post))
</script>
