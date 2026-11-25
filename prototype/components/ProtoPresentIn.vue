<!-- PROTOTYPE pages-playlists : lien inverse « Présent dans… » sur la fiche d’un objet (P4.1-2, RG-14, décision 8).
     Playlists publiées seulement, toutes organisations (RG-5, RG-17) ; les pages n’y figurent pas. -->
<template>
  <ClientOnly>
    <div
      v-if="playlists.length"
      class="space-y-1"
    >
      <dt class="text-sm text-gray-plain font-bold pb-0">
        {{ $t('Présent dans') }}
      </dt>
      <dd class="p-0 text-sm">
        <ul class="p-0 m-0 list-none space-y-1">
          <li
            v-for="playlist in shown"
            :key="playlist.id"
            class="p-0 flex items-start gap-1"
          >
            <RiPlayList2Line
              class="size-4 shrink-0 mt-0.5 text-gray-medium"
              aria-hidden="true"
            />
            <span>
              <NuxtLink
                :to="`/organizations/${playlist.organization.slug}/playlists/${playlist.slug}`"
                class="font-bold"
              >{{ playlist.name }}</NuxtLink>
              <span class="text-gray-medium"> ({{ playlist.organization.name }})</span>
            </span>
          </li>
        </ul>
        <!-- Écart RG-14 : 3 playlists, puis « Voir plus » -->
        <button
          v-if="playlists.length > LIMIT"
          type="button"
          class="fr-link text-sm mt-1"
          @click="expanded = !expanded"
        >
          {{ expanded ? $t('Voir moins') : $t('Voir les {n} autres', { n: playlists.length - LIMIT }) }}
        </button>
      </dd>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import { RiPlayList2Line } from '@remixicon/vue'
import { usePrototypeStore } from '~/prototype/store'
import type { PlaylistElementClass } from '~/prototype/types'

const props = defineProps<{
  objectClass: PlaylistElementClass
  objectId: string
}>()

const LIMIT = 3
const store = usePrototypeStore()
const expanded = ref(false)

const playlists = computed(() => store.playlistsContaining(props.objectClass, props.objectId))
const shown = computed(() => expanded.value ? playlists.value : playlists.value.slice(0, LIMIT))
</script>
