<!-- PROTOTYPE pages-playlists : paramètres d’une page d’organisation (P2.2, P5, RG-3, RG-4, RG-10, RG-13, CL-7, écart RG-18).
     Comme pour un article : titre, URL et description ici ; le contenu se modifie sur la page elle-même, comme la présentation d’organisation.
     Les modifications d’une page publiée vont dans son brouillon de version (RG-4). -->
<template>
  <div class="pb-24">
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem :to="listUrl">
        {{ $t('Pages') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ page ? store.pageContent(page).name : '' }}</BreadcrumbItem>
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
            {{ $t('Paramètres de la page') }}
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
          <BrandedButton
            size="xs"
            color="secondary"
            :icon="RiEyeLine"
            :href="pageUrl"
          >
            {{ $t('Voir la page') }}
          </BrandedButton>
          <BrandedButton
            size="xs"
            :icon="RiEditLine"
            :href="`${pageUrl}?edit=true`"
          >
            {{ $t('Modifier le contenu') }}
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
          {{ $t('Les visiteurs voient toujours la version en ligne, publiée le {date}. Pour publier vos modifications, ouvrez la page, cliquez sur « Modifier », activez « Publier les modifications » dans la barre du bas, puis sauvegardez.', { date: formatDate(page.published) }) }}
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
        {{ $t('Brouillon : seuls les membres de l’organisation voient cette page. Elle se publie depuis la page elle-même, dans la barre de sauvegarde.') }}
      </SimpleBanner>

      <form
        class="space-y-6 mb-8"
        novalidate
        @submit.prevent="save"
      >
        <ProtoPageMetaForm
          :key="`meta-${page.id}-${version}`"
          v-model="content"
          :organization
          :errors
          :slug-locked="!!page.published"
        />
        <div class="flex justify-end">
          <BrandedButton type="submit">
            {{ $t('Enregistrer') }}
          </BrandedButton>
        </div>
      </form>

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
import { Badge, BrandedButton, SimpleBanner, useFormatDate } from '@datagouv/components-next'
import { RiDeleteBinLine, RiEditLine, RiEyeLine, RiEyeOffLine } from '@remixicon/vue'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ProtoPageMetaForm from '~/prototype/components/ProtoPageMetaForm.vue'
import { checkPage, cleanPage, type PageErrors } from '~/prototype/pageRules'
import { findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPageContent } from '~/prototype/types'

const route = useRoute()
const { t } = useTranslation()
const { formatDate } = useFormatDate()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))
const page = computed(() => store.getPageById(route.params.id as string))
const listUrl = computed(() => `/prototype/organizations/${route.params.oid}/pages`)
const pageUrl = computed(() => page.value ? `/organizations/${page.value.organization.slug}/pages/${page.value.slug}` : '')

const content = ref<OrgPageContent>({ name: '', slug: '', headline: '', image: null, blocs: [] })
const errors = ref<PageErrors>({})
// Change à chaque rechargement du contenu, pour repartir d’une copie fraîche dans le formulaire
const version = ref(0)

function load() {
  if (!page.value) return
  content.value = store.pageContent(page.value)
  errors.value = {}
  version.value++
}
watch(() => page.value?.id, load, { immediate: true })

// Enregistrer : un titre et une URL libre suffisent (RG-10, CL-7) ; la description n’est exigée qu’à la publication
function save() {
  const current = page.value
  if (!current) return
  // Les blocs ne changent pas ici : ceux de la dernière version enregistrée
  const value = { ...content.value, blocs: store.pageContent(current).blocs }
  errors.value = checkPage(value, { forPublish: false }, { t, isSlugTaken: slug => store.isPageSlugTaken(current.organization.id, slug, current.id) })
  if (Object.keys(errors.value).length) return
  store.savePage(current.id, cleanPage(value))
  toast.success(current.published
    ? t('Modifications enregistrées. La version en ligne reste inchangée jusqu’à leur publication.')
    : t('Paramètres enregistrés.'))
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
