<!-- PROTOTYPE pages-playlists : onglet « Pages » de la page d’organisation (P2.5, P3.1, RG-5).
     Pages en cartes d’articles (PostCard). -->
<template>
  <div>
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

    <!-- L’onglet n’apparaît qu’avec au moins une page publiée : ce message ne se voit qu’en saisissant l’adresse -->
    <p
      v-else
      class="fr-text--sm text-gray-medium"
    >
      {{ $t('Cette organisation n’a pas encore publié de page.') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import type { Organization } from '@datagouv/components-next'
import PostCard from '~/components/Post/card.vue'
import { usePrototypeStore } from '~/prototype/store'
import type { Post } from '~/types/posts'

const props = defineProps<{
  organization: Organization
}>()

const store = usePrototypeStore()

// Vue visiteur : pages publiées seulement, la plus récente d’abord (RG-5).
// Une page d’organisation a la forme d’un Post : PostCard lit son titre, son adresse et sa date de publication
const pages = computed(() => store.listPages(props.organization.id).map(page => ({
  ...page,
  page: `/organizations/${props.organization.slug}/pages/${page.slug}`,
  image: null,
}) as unknown as Post))
</script>
