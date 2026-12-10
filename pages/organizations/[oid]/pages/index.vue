<!-- PROTOTYPE pages-playlists : onglet « Pages » de la page d’organisation (P2.5, P3.1, RG-5).
     Même présentation que les autres onglets : un compteur, puis une carte par page (PostCard de datagouv-components, comme les articles). -->
<template>
  <div>
    <p class="text-sm font-bold mb-4">
      {{ $t('{n} pages | {n} page | {n} pages', pages.length) }}
    </p>
    <ul
      v-if="pages.length"
      class="space-y-4 p-0 list-none"
    >
      <li
        v-for="page in pages"
        :key="page.id"
        class="p-0"
      >
        <PostCard :post="page" />
      </li>
    </ul>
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
import { PostCard, type Organization, type Post } from '@datagouv/components-next'
import { usePrototypeStore } from '~/prototype/store'

const props = defineProps<{
  organization: Organization
}>()

const store = usePrototypeStore()

// Vue visiteur : pages publiées seulement, la plus récente d’abord (RG-5).
// Une page d’organisation a la forme d’un Post : la carte lit son titre, son adresse, sa couverture, son entête et sa date de publication.
const pages = computed(() => store.listPages(props.organization.id).map(page => ({
  ...page,
  page: `/organizations/${props.organization.slug}/pages/${page.slug}`,
  image: page.image ?? null,
}) as unknown as Post))
</script>
