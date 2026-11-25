<!-- PROTOTYPE pages-playlists : page publique d’une organisation (P2.5, RG-12, RG-13, CL-14).
     Rendue sous l’en-tête de l’organisation, sur toute la largeur comme la présentation ; blocs en lecture seule. -->
<template>
  <ClientOnly>
    <!-- Version publiée seulement : un brouillon de version reste invisible (RG-4) -->
    <ProtoPageView
      v-if="page"
      :content="page"
      :organization
      :date="page.published"
    />
    <div
      v-else
      class="container bg-white py-12"
    >
      <h2 class="text-xl font-bold">
        {{ $t('Cette page n’existe pas ou n’est pas publiée.') }}
      </h2>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import type { Organization } from '@datagouv/components-next'
import ProtoPageView from '~/prototype/components/ProtoPageView.vue'
import { usePrototypeStore } from '~/prototype/store'

const props = defineProps<{
  organization: Organization
}>()

const route = useRoute()
const store = usePrototypeStore()

// Vue visiteur : un brouillon n’est pas accessible (RG-3)
const page = computed(() => store.getPublishedPage(props.organization.id, route.params.slug as string))

useSeoMeta({
  title: computed(() => page.value ? `${page.value.name} - ${props.organization.name}` : undefined),
  description: computed(() => page.value?.headline),
  robots: 'noindex',
})
</script>
