<!-- PROTOTYPE pages-playlists : éditeur d’une page d’organisation (P2.2-4, RG-10, RG-13, CL-7), avec l’éditeur de blocs
     des pages éditoriales. Les modifications d’une page publiée vont dans son brouillon de version (RG-4). -->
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
      <div class="flex flex-wrap items-center gap-3 mb-5">
        <h1 class="font-extrabold text-2xl text-gray-title m-0">
          {{ page.name }}
        </h1>
        <Badge
          :tone="page.published ? 'success' : 'neutral'"
          medium
        >
          {{ page.published ? $t('Publiée') : $t('Brouillon') }}
        </Badge>
      </div>

      <SimpleBanner
        v-if="!page.published"
        type="gray"
        class="mb-6"
      >
        {{ $t('Brouillon : seuls les membres de l’organisation voient cette page. Pour la publier, activez « Publier » dans la barre du bas, puis sauvegardez.') }}
      </SimpleBanner>

      <ProtoPageMetaForm
        :key="`meta-${page.id}`"
        v-model="content"
        :organization
        :errors
        :slug-locked="!!page.published"
        class="mb-6"
      />

      <h2 class="text-sm font-bold uppercase mb-3">
        {{ $t('Contenu de la page') }}
      </h2>
      <div class="bg-white">
        <!-- RG-11, écart : mêmes exclusions que la présentation d’organisation (pas de sections colorées) -->
        <EditoBlocs
          :key="page.id"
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
  </div>
</template>

<script setup lang="ts">
import { Badge, SimpleBanner } from '@datagouv/components-next'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ToggleSwitch from '~/components/Form/ToggleSwitch.vue'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import ProtoPageMetaForm from '~/prototype/components/ProtoPageMetaForm.vue'
import { checkPage, cleanPage, type PageErrors } from '~/prototype/pageRules'
import { clone, findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPageContent } from '~/prototype/types'
import type { PageBloc } from '~/types/pages'

const route = useRoute()
const { t } = useTranslation()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))
const page = computed(() => store.getPageById(route.params.id as string))
const listUrl = computed(() => `/prototype/organizations/${route.params.oid}/pages`)

const content = ref<OrgPageContent>({ name: '', slug: '', headline: '', blocs: [] })
const errors = ref<PageErrors>({})
const wantPublished = ref(false)

function load() {
  if (!page.value) return
  content.value = store.pageContent(page.value)
  errors.value = {}
}
watch(() => page.value?.id, load, { immediate: true })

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
</script>
