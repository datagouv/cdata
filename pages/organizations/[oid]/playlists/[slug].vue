<!-- PROTOTYPE pages-playlists : route publique d’une playlist, rattachée à l’organisation (décision 3, RG-13) -->
<template>
  <ClientOnly>
    <ProtoPlaylistView
      v-if="playlist"
      :playlist
    />
    <div
      v-else
      class="py-12"
    >
      <h2 class="text-xl font-bold">
        {{ $t('Cette playlist n’existe pas ou n’est pas publiée.') }}
      </h2>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import type { Organization } from '@datagouv/components-next'
import ProtoPlaylistView from '~/prototype/components/ProtoPlaylistView.vue'
import { usePrototypeStore } from '~/prototype/store'

const props = defineProps<{
  organization: Organization
}>()

const route = useRoute()
const store = usePrototypeStore()

// Vue visiteur : un brouillon n’est pas accessible (RG-3, RG-5)
const playlist = computed(() => store.getPlaylist(props.organization.id, route.params.slug as string))

useSeoMeta({
  title: computed(() => playlist.value ? `${playlist.value.name} - ${props.organization.name}` : undefined),
  description: computed(() => playlist.value?.description),
  robots: 'noindex',
})
</script>
