<!-- PROTOTYPE pages-playlists : bloc playlist de l’éditeur de pages (P2.3, RG-11, RG-12, CL-4, CL-14).
     Il référence une playlist et affiche toujours sa version publiée en cours. -->
<template>
  <div class="min-w-0">
    <div
      v-if="edit"
      class="mb-4 p-4 bg-gray-lowest border border-dashed border-gray-default"
    >
      <div class="fr-select-group mb-2">
        <label
          class="fr-label text-sm font-bold"
          :for="selectId"
        >
          {{ $t('Playlist') }}
        </label>
        <select
          :id="selectId"
          class="fr-select text-sm"
          :value="bloc.playlist?.id ?? ''"
          @change="choose(($event.target as HTMLSelectElement).value)"
        >
          <option
            value=""
            disabled
          >
            {{ $t('Choisir une playlist publiée') }}
          </option>
          <optgroup
            v-for="group in choices"
            :key="group.organization"
            :label="group.organization"
          >
            <option
              v-for="choice in group.playlists"
              :key="choice.id"
              :value="choice.id"
            >
              {{ choice.name }}
            </option>
          </optgroup>
        </select>
      </div>
      <p class="text-xs text-gray-medium m-0">
        {{ $t('Toutes les playlists publiées, de votre organisation ou d’une autre. La page affiche toujours leur dernière version publiée.') }}
      </p>
      <!-- CL-4, RG-17 : playlist dépubliée ou supprimée, signalée aux membres -->
      <SimpleBanner
        v-if="bloc.playlist && !playlist"
        type="warning"
        class="mt-3 text-sm"
      >
        {{ $t('La playlist de ce bloc n’est plus publiée : le bloc est masqué aux visiteurs. Choisissez-en une autre ou supprimez le bloc.') }}
      </SimpleBanner>
    </div>

    <!-- Vue visiteur : rien si la playlist n’est plus publiée (CL-4) -->
    <article
      v-if="playlist"
      :class="{ 'pointer-events-none select-none': edit }"
    >
      <p class="flex items-center gap-1 text-sm font-bold uppercase text-gray-medium mb-1">
        <RiBookShelfLine
          class="size-4"
          aria-hidden="true"
        />
        {{ $t('Playlist · {organization}', { organization: playlist.organization.name }) }}
      </p>
      <h2 class="text-2xl font-extrabold mb-2">
        <NuxtLink
          :to="playlistUrl"
          class="bg-none"
        >
          {{ playlist.name }}
        </NuxtLink>
      </h2>
      <MarkdownViewer
        v-if="playlist.description"
        :content="playlist.description"
        size="md"
        class="mb-4"
      />
      <ProtoPlaylistElements
        :playlist
        section-tag="h3"
        card-tag="h4"
      />
      <!-- Écart (bloc playlist) : tous les éléments disponibles, puis un lien vers la playlist -->
      <BrandedButton
        color="secondary"
        size="xs"
        :href="playlistUrl"
        :icon="RiArrowRightLine"
        icon-right
      >
        {{ $t('Voir la playlist') }}
      </BrandedButton>
    </article>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, MarkdownViewer, SimpleBanner } from '@datagouv/components-next'
import { RiArrowRightLine, RiBookShelfLine } from '@remixicon/vue'
import ProtoPlaylistElements from '~/prototype/components/ProtoPlaylistElements.vue'
import { usePrototypeStore } from '~/prototype/store'
import type { Playlist, PlaylistBloc } from '~/prototype/types'

defineProps<{
  edit: boolean
}>()

const bloc = defineModel<PlaylistBloc>({ required: true })

const store = usePrototypeStore()
const selectId = useId()

// RG-12, CL-14 : version publiée en cours ; null si dépubliée ou supprimée (RG-17)
const playlist = computed(() => bloc.value.playlist ? store.getPublishedPlaylistById(bloc.value.playlist.id) : null)
const playlistUrl = computed(() => playlist.value ? `/organizations/${playlist.value.organization.slug}/playlists/${playlist.value.slug}` : '')

// Playlists publiées de toutes les organisations, rangées par organisation
const choices = computed(() => {
  const byOrganization = new Map<string, Array<Playlist>>()
  for (const choice of store.listAllPublishedPlaylists()) {
    const name = choice.organization.name
    byOrganization.set(name, [...(byOrganization.get(name) ?? []), choice])
  }
  return [...byOrganization].map(([organization, playlists]) => ({ organization, playlists }))
})

function choose(id: string) {
  bloc.value = { ...bloc.value, playlist: id ? { id } : null }
}
</script>
