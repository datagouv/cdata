<!-- PROTOTYPE pages-playlists : éditeur d’une page d’organisation (P2.2-4, P5, RG-3, RG-4, RG-10, RG-13, CL-7, écart RG-18),
     avec l’éditeur de blocs des pages éditoriales. Les modifications d’une page publiée vont dans son brouillon de version (RG-4). -->
<template>
  <div class="pb-24">
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem :to="listUrl">
        {{ $t('Pages') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ page?.name }}</BreadcrumbItem>
    </Breadcrumb>

    <SimpleBanner
      v-if="!page || !isMember || !organization"
      type="gray"
    >
      {{ !page ? $t('Cette page n’existe pas ou a été supprimée.') : $t('Seuls les membres de l’organisation peuvent modifier ses pages. Changez d’organisation dans « Je suis membre de… ».') }}
    </SimpleBanner>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="font-extrabold text-2xl text-gray-title m-0">
            {{ page.name }}
          </h1>
          <!-- RG-3 : brouillon ou publiée ; RG-4 : brouillon de version -->
          <Badge
            :tone="page.published ? 'success' : 'neutral'"
            medium
          >
            {{ page.published ? $t('Publiée') : $t('Brouillon') }}
          </Badge>
          <Badge
            v-if="page.published && page.draft"
            tone="warning"
            medium
          >
            {{ $t('Modifications non publiées') }}
          </Badge>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <SegmentedControl
            v-model="mode"
            :options="[
              { value: 'edit', label: $t('Modifier'), icon: RiEditLine },
              { value: 'preview', label: $t('Prévisualiser'), icon: RiEyeLine },
            ]"
          />
          <BrandedButton
            v-if="page.published"
            size="xs"
            color="secondary"
            :icon="RiExternalLinkLine"
            :href="publicUrl"
          >
            {{ $t('Voir la version en ligne') }}
          </BrandedButton>
        </div>
      </div>

      <!-- RG-4 : distinguer la version en ligne du brouillon de version -->
      <SimpleBanner
        v-if="page.published && page.draft"
        type="warning"
        class="mb-6"
      >
        <p class="font-bold mb-1">
          {{ $t('Modifications non publiées') }}
        </p>
        <p class="mb-3 text-sm">
          {{ $t('Les visiteurs voient toujours la version en ligne, publiée le {date}. Vos modifications ne la remplaceront qu’une fois publiées : activez « Publier les modifications » dans la barre du bas, puis sauvegardez.', { date: formatDate(page.published) }) }}
        </p>
        <BrandedButton
          size="xs"
          color="secondary"
          @click="discard"
        >
          {{ $t('Abandonner les modifications') }}
        </BrandedButton>
      </SimpleBanner>
      <SimpleBanner
        v-else-if="!page.published"
        type="gray"
        class="mb-6"
      >
        {{ $t('Brouillon : seuls les membres de l’organisation voient cette page. Pour la publier, activez « Publier la page » dans la barre du bas, puis sauvegardez.') }}
      </SimpleBanner>

      <!-- RG-17, CL-4 : une playlist intégrée n’est plus publiée ; son bloc est masqué aux visiteurs -->
      <SimpleBanner
        v-if="hiddenPlaylistBlocs"
        type="warning"
        class="mb-6"
        data-testid="hidden-playlist-blocs"
      >
        <p class="font-bold mb-1">
          {{ $t('{n} blocs playlist masqués aux visiteurs | {n} bloc playlist masqué aux visiteurs | {n} blocs playlist masqués aux visiteurs', hiddenPlaylistBlocs) }}
        </p>
        <p class="mb-0 text-sm">
          {{ $t('Une playlist intégrée à cette page a été dépubliée ou supprimée par son organisation. Son bloc réapparaîtra si elle est publiée de nouveau ; vous pouvez aussi choisir une autre playlist ou supprimer le bloc.') }}
        </p>
      </SimpleBanner>

      <!-- Aperçu : la page telle que les visiteurs la verront, d’après la dernière version enregistrée -->
      <template v-if="mode === 'preview'">
        <p class="text-sm text-gray-medium mb-3">
          {{ page.published && page.draft
            ? $t('Aperçu des modifications enregistrées, telles qu’elles apparaîtront une fois publiées.')
            : page.published ? $t('Aperçu de la version en ligne.') : $t('Aperçu du brouillon enregistré, tel qu’il apparaîtra une fois publié.') }}
        </p>
        <div
          class="border border-gray-default bg-gray-some"
          data-testid="page-preview"
        >
          <ProtoPageView
            :content="store.pageContent(page)"
            :organization
            :date="page.published && !page.draft ? page.published : null"
          />
        </div>
      </template>

      <template v-else>
        <ProtoPageMetaForm
          :key="`meta-${page.id}-${version}`"
          v-model="content"
          :organization
          :errors
          :slug-locked="!!page.published"
          class="mb-6"
        />

        <h2 class="text-sm font-bold uppercase mb-3">
          {{ $t('Contenu de la page') }}
        </h2>
        <div class="bg-white mb-8">
          <!-- RG-11, écart : mêmes exclusions que la présentation d’organisation (pas de sections colorées) -->
          <EditoBlocs
            :key="`${page.id}-${version}`"
            :blocs="content.blocs"
            edit
            hide-edit-button
            for-organization
            :on-save="onSave"
            @cancel="load"
          >
            <template #save-extra>
              <!-- P2.4 : publication depuis la barre de sauvegarde, comme la présentation d’organisation -->
              <ToggleSwitch
                v-model="wantPublished"
                :label="page.published ? $t('Publier les modifications') : $t('Publier la page')"
                :label-true="page.published ? $t('Remplaceront la version en ligne') : $t('Sera publiée')"
                :label-false="page.published ? $t('Resteront non publiées') : $t('Restera en brouillon')"
              />
            </template>
          </EditoBlocs>
        </div>
      </template>

      <!-- P5.3, P5.4 -->
      <div class="flex flex-wrap gap-2 border-t border-gray-default pt-6">
        <BrandedButton
          v-if="page.published"
          color="secondary"
          :icon="RiEyeOffLine"
          @click="unpublish"
        >
          {{ $t('Dépublier') }}
        </BrandedButton>
        <BrandedButton
          color="danger"
          :icon="RiDeleteBinLine"
          @click="remove"
        >
          {{ $t('Supprimer') }}
        </BrandedButton>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, SegmentedControl, SimpleBanner, useFormatDate } from '@datagouv/components-next'
import { RiDeleteBinLine, RiEditLine, RiExternalLinkLine, RiEyeLine, RiEyeOffLine } from '@remixicon/vue'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ToggleSwitch from '~/components/Form/ToggleSwitch.vue'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import ProtoPageMetaForm from '~/prototype/components/ProtoPageMetaForm.vue'
import ProtoPageView from '~/prototype/components/ProtoPageView.vue'
import { checkPage, cleanPage, playlistBlocsWithoutPublishedPlaylist, type PageErrors } from '~/prototype/pageRules'
import { clone, findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPageContent } from '~/prototype/types'
import type { PageBloc } from '~/types/pages'

const route = useRoute()
const { t } = useTranslation()
const { formatDate } = useFormatDate()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))
const page = computed(() => store.getPageById(route.params.id as string))
const listUrl = computed(() => `/prototype/organizations/${route.params.oid}/pages`)
const publicUrl = computed(() => page.value ? `/organizations/${page.value.organization.slug}/pages/${page.value.slug}` : '')

// Compté sur la dernière version enregistrée de la page
const hiddenPlaylistBlocs = computed(() => page.value ? playlistBlocsWithoutPublishedPlaylist(store.pageContent(page.value).blocs, id => !!store.getPublishedPlaylistById(id)) : 0)

// Comme la présentation d’organisation : passer à l’aperçu quitte l’édition, les changements non sauvegardés sont perdus.
const mode = ref<'edit' | 'preview'>('edit')

const content = ref<OrgPageContent>({ name: '', slug: '', headline: '', blocs: [] })
const errors = ref<PageErrors>({})
const wantPublished = ref(false)
// Change à chaque rechargement du contenu, pour repartir d’une copie fraîche dans l’éditeur de blocs
const version = ref(0)

function load() {
  if (!page.value) return
  content.value = store.pageContent(page.value)
  errors.value = {}
  version.value++
}
watch(() => page.value?.id, load, { immediate: true })
watch(mode, load)

async function onSave(blocs: Array<PageBloc>) {
  const current = page.value
  if (!current) return
  const value = { ...content.value, blocs: clone(blocs) }
  // RG-10 : titre, URL et description obligatoires pour publier ; CL-7 : URL libre dans l’organisation
  errors.value = checkPage(value, { forPublish: wantPublished.value }, { t, isSlugTaken: slug => store.isPageSlugTaken(current.organization.id, slug, current.id) })
  if (Object.keys(errors.value).length) {
    // Pas de toast : il masquerait la barre de sauvegarde. Les erreurs s’affichent sous les champs, en haut de la page.
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // Les blocs restent en édition
    throw new Error('invalid')
  }
  const cleaned = cleanPage(value)
  if (wantPublished.value) {
    const wasPublished = !!current.published
    store.publishPage(current.id, cleaned)
    toast.success(wasPublished ? t('Modifications publiées : elles remplacent la version en ligne.') : t('Page publiée.'))
    wantPublished.value = false
  }
  else {
    store.savePage(current.id, cleaned)
    toast.success(current.published
      ? t('Modifications enregistrées. La version en ligne reste inchangée jusqu’à leur publication.')
      : t('Brouillon enregistré.'))
  }
  load()
}

// P5.2
function discard() {
  if (!page.value) return
  store.discardPageDraft(page.value.id)
  toast.info(t('Modifications abandonnées : la version en ligne est inchangée.'))
  load()
}

// P5.3
function unpublish() {
  if (!page.value) return
  if (!window.confirm(t('Dépublier « {name} » ? Elle disparaîtra pour les visiteurs et de la page de l’organisation.', { name: page.value.name }))) return
  store.unpublishPage(page.value.id)
  toast.success(t('Page dépubliée : elle est de nouveau en brouillon.'))
  load()
}

// P5.4, écart RG-18 : suppression définitive après confirmation
function remove() {
  if (!page.value) return
  if (!window.confirm(t('Supprimer définitivement « {name} » ? Cette action est irréversible.', { name: page.value.name }))) return
  const name = page.value.name
  store.removePage(page.value.id)
  toast.success(t('Page « {name} » supprimée.', { name }))
  navigateTo(listUrl.value)
}
</script>
