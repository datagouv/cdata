<!-- PROTOTYPE pages-playlists : édition d’une playlist (P1, P5, RG-3, RG-4, RG-5, écart RG-18).
     Publiée : les modifications vont dans un brouillon de version, la version en ligne reste visible jusqu’à leur publication. -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem :to="listUrl">
        {{ $t('Playlists') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ playlist?.name }}</BreadcrumbItem>
    </Breadcrumb>

    <SimpleBanner
      v-if="!playlist || !isMember"
      type="gray"
    >
      {{ !playlist ? $t('Cette playlist n’existe pas ou a été supprimée.') : $t('Seuls les membres de l’organisation peuvent modifier ses playlists. Changez d’organisation dans « Je suis membre de… ».') }}
    </SimpleBanner>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="font-extrabold text-2xl text-gray-title m-0">
            {{ playlist.name }}
          </h1>
          <Badge
            :tone="playlist.published ? 'success' : 'neutral'"
            medium
          >
            {{ playlist.published ? $t('Publiée') : $t('Brouillon') }}
          </Badge>
        </div>
        <BrandedButton
          v-if="playlist.published"
          size="xs"
          color="secondary"
          :icon="RiEyeLine"
          :href="publicUrl"
        >
          {{ $t('Voir la version en ligne') }}
        </BrandedButton>
      </div>

      <!-- RG-4 : distinguer la version en ligne du brouillon de version -->
      <SimpleBanner
        v-if="playlist.published && (playlist.draft || dirty)"
        type="warning"
        class="mb-6"
      >
        <p class="font-bold mb-1">
          {{ playlist.draft && !dirty ? $t('Modifications non publiées') : $t('Modifications en cours') }}
        </p>
        <p class="mb-0 text-sm">
          {{ $t('Les visiteurs voient toujours la version en ligne, publiée le {date}. Vos modifications ne la remplaceront qu’une fois publiées.', { date: formatDate(playlist.published) }) }}
        </p>
      </SimpleBanner>
      <SimpleBanner
        v-else-if="!playlist.published"
        type="gray"
        class="mb-6"
      >
        {{ $t('Brouillon : seuls les membres de l’organisation voient cette playlist. Elle n’apparaît ni sur la page de l’organisation, ni sur les fiches des objets.') }}
      </SimpleBanner>

      <form
        class="space-y-6"
        novalidate
        @submit.prevent="save"
      >
        <ProtoPlaylistEditor
          v-model="content"
          :errors
        />

        <div class="flex flex-wrap justify-between gap-2">
          <div class="flex flex-wrap gap-2">
            <BrandedButton
              v-if="playlist.published"
              type="button"
              color="secondary"
              :icon="RiEyeOffLine"
              @click="unpublish"
            >
              {{ $t('Dépublier') }}
            </BrandedButton>
            <BrandedButton
              type="button"
              color="danger"
              :icon="RiDeleteBinLine"
              @click="remove"
            >
              {{ $t('Supprimer') }}
            </BrandedButton>
          </div>
          <div class="flex flex-wrap gap-2">
            <BrandedButton
              v-if="playlist.published && (playlist.draft || dirty)"
              type="button"
              color="tertiary"
              @click="discard"
            >
              {{ $t('Abandonner les modifications') }}
            </BrandedButton>
            <BrandedButton
              type="submit"
              color="secondary"
            >
              {{ playlist.published ? $t('Enregistrer les modifications') : $t('Enregistrer le brouillon') }}
            </BrandedButton>
            <BrandedButton
              v-if="!playlist.published || playlist.draft || dirty"
              type="button"
              @click="publish"
            >
              {{ playlist.published ? $t('Publier les modifications') : $t('Publier') }}
            </BrandedButton>
          </div>
        </div>
      </form>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, SimpleBanner, useFormatDate } from '@datagouv/components-next'
import { RiDeleteBinLine, RiEyeLine, RiEyeOffLine } from '@remixicon/vue'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ProtoPlaylistEditor from '~/prototype/components/ProtoPlaylistEditor.vue'
import { clone, findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { PlaylistContent } from '~/prototype/types'

const route = useRoute()
const { t } = useTranslation()
const { formatDate } = useFormatDate()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))
const playlist = computed(() => store.getPlaylistById(route.params.id as string))
const listUrl = computed(() => `/prototype/organizations/${route.params.oid}/playlists`)
const publicUrl = computed(() => playlist.value ? `/organizations/${playlist.value.organization.slug}/playlists/${playlist.value.slug}` : '')

const content = ref<PlaylistContent>({ name: '', description: '', elements: [], sections: [] })
const saved = ref('')
function load() {
  if (!playlist.value) return
  content.value = store.editableContent(playlist.value)
  saved.value = JSON.stringify(content.value)
}
watch(() => playlist.value?.id, load, { immediate: true })

// Modifications pas encore enregistrées dans le brouillon (de version)
const dirty = computed(() => JSON.stringify(content.value) !== saved.value)

const errors = ref<{ name?: string | null, sections?: boolean }>({})
watch(() => content.value.name, () => errors.value = {})

function validContent(): PlaylistContent | null {
  const name = content.value.name.trim()
  // RG-7 : titre obligatoire
  if (!name) {
    errors.value = { name: t('Le titre est obligatoire.') }
    return null
  }
  // Chaque section a un titre
  if (content.value.sections.some(section => !section.title.trim())) {
    errors.value = { sections: true }
    toast.error(t('Donnez un titre à chaque section.'))
    return null
  }
  return clone({ ...content.value, name })
}

function save() {
  const value = validContent()
  if (!value || !playlist.value) return
  if (playlist.value.published) {
    store.saveDraftVersion(playlist.value.id, value)
    toast.success(t('Modifications enregistrées. La version en ligne reste inchangée jusqu’à leur publication.'))
  }
  else {
    store.saveDraft(playlist.value.id, value)
    toast.success(t('Brouillon enregistré.'))
  }
  load()
}

function publish() {
  const value = validContent()
  if (!value || !playlist.value) return
  const wasPublished = !!playlist.value.published
  store.publish(playlist.value.id, value)
  toast.success(wasPublished ? t('Modifications publiées : elles remplacent la version en ligne.') : t('Playlist publiée.'))
  load()
}

function discard() {
  if (!playlist.value) return
  store.discardDraftVersion(playlist.value.id)
  toast.info(t('Modifications abandonnées : la version en ligne est inchangée.'))
  load()
}

function unpublish() {
  if (!playlist.value) return
  if (!window.confirm(t('Dépublier « {name} » ? Elle disparaîtra pour les visiteurs, de la page de l’organisation et des fiches des objets.', { name: playlist.value.name }))) return
  store.unpublish(playlist.value.id)
  toast.success(t('Playlist dépubliée : elle est de nouveau en brouillon.'))
  load()
}

function remove() {
  if (!playlist.value) return
  if (!window.confirm(t('Supprimer définitivement « {name} » ? Cette action est irréversible.', { name: playlist.value.name }))) return
  const name = playlist.value.name
  store.removePlaylist(playlist.value.id)
  toast.success(t('Playlist « {name} » supprimée.', { name }))
  navigateTo(listUrl.value)
}
</script>
