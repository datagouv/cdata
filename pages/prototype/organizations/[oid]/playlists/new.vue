<!-- PROTOTYPE pages-playlists : création d’une playlist (P1, RG-3, RG-7, CL-6, CL-7). -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem :to="`/prototype/organizations/${route.params.oid}/playlists`">
        {{ $t('Playlists') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ $t('Nouvelle playlist') }}</BreadcrumbItem>
    </Breadcrumb>
    <h1 class="font-extrabold text-2xl text-gray-title mb-5">
      {{ $t('Nouvelle playlist') }}
    </h1>

    <SimpleBanner
      v-if="!organization || !isMember"
      type="gray"
    >
      {{ $t('Seuls les membres de l’organisation peuvent créer ses playlists. Changez d’organisation dans « Je suis membre de… ».') }}
    </SimpleBanner>

    <form
      v-else
      class="space-y-6"
      novalidate
      @submit.prevent="save({ publish: false })"
    >
      <ProtoPlaylistEditor
        v-model="content"
        :errors
      />
      <div class="flex flex-wrap justify-end gap-2">
        <!-- RG-3 : un brouillon n’est visible que des membres -->
        <BrandedButton
          type="submit"
          color="secondary"
        >
          {{ $t('Enregistrer le brouillon') }}
        </BrandedButton>
        <BrandedButton
          type="button"
          @click="save({ publish: true })"
        >
          {{ $t('Publier') }}
        </BrandedButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, SimpleBanner } from '@datagouv/components-next'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ProtoPlaylistEditor from '~/prototype/components/ProtoPlaylistEditor.vue'
import { findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { PlaylistContent } from '~/prototype/types'
import { slugify } from '~/utils/headings'

const route = useRoute()
const { t } = useTranslation()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))

const content = ref<PlaylistContent>({ name: '', description: '', elements: [], sections: [] })
const errors = ref<{ name?: string | null, sections?: boolean }>({})
watch(() => content.value.name, () => errors.value = {})

function save({ publish }: { publish: boolean }) {
  if (!organization.value) return
  const name = content.value.name.trim()
  // RG-7 : titre obligatoire
  if (!name) {
    errors.value = { name: t('Le titre est obligatoire.') }
    return
  }
  // Chaque section a un titre
  if (content.value.sections.some(section => !section.title.trim())) {
    errors.value = { sections: true }
    toast.error(t('Donnez un titre à chaque section.'))
    return
  }
  // CL-7 : l’URL dérivée du titre doit être libre dans l’organisation
  const slug = slugify(name)
  if (store.isSlugTaken(organization.value.id, slug)) {
    errors.value = { name: t('Une autre playlist de votre organisation utilise déjà l’adresse « {slug} ». Choisissez un autre titre.', { slug }) }
    return
  }
  errors.value = {}
  // CL-6 : une playlist sans élément peut être publiée
  const playlist = store.createPlaylist(organization.value, { ...content.value, name }, { publish })
  toast.success(publish ? t('Playlist « {name} » publiée.', { name }) : t('Brouillon « {name} » enregistré.', { name }))
  navigateTo(`/prototype/organizations/${playlist.organization.id}/playlists`)
}
</script>
