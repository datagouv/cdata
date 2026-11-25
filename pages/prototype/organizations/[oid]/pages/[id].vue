<!-- PROTOTYPE pages-playlists : éditeur d’une page d’organisation (P2.3), avec l’éditeur de blocs des pages éditoriales.
     Les modifications d’une page publiée vont dans son brouillon de version (RG-4). -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem>{{ $t('Pages') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ page?.name }}</BreadcrumbItem>
    </Breadcrumb>

    <SimpleBanner
      v-if="!page || !isMember"
      type="gray"
    >
      {{ !page ? $t('Cette page n’existe pas ou a été supprimée.') : $t('Seuls les membres de l’organisation peuvent modifier ses pages. Changez d’organisation dans « Je suis membre de… ».') }}
    </SimpleBanner>

    <template v-else>
      <h1 class="font-extrabold text-2xl text-gray-title mb-5">
        {{ content.name }}
      </h1>
      <div class="bg-white">
        <!-- RG-11, écart : mêmes exclusions que la présentation d’organisation (pas de sections colorées) -->
        <EditoBlocs
          :key="page.id"
          :blocs="content.blocs"
          edit
          hide-edit-button
          for-organization
          :on-save="onSave"
        />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { SimpleBanner } from '@datagouv/components-next'
import { toast } from 'vue-sonner'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import { clone, findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPageContent } from '~/prototype/types'
import type { PageBloc } from '~/types/pages'

const route = useRoute()
const { t } = useTranslation()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))
const page = computed(() => store.getPageById(route.params.id as string))

const content = ref<OrgPageContent>({ name: '', slug: '', headline: '', blocs: [] })
watch(() => page.value?.id, () => {
  if (page.value) content.value = store.pageContent(page.value)
}, { immediate: true })

async function onSave(blocs: Array<PageBloc>) {
  if (!page.value) return
  content.value = { ...content.value, blocs: clone(blocs) }
  store.savePage(page.value.id, content.value)
  toast.success(page.value.published
    ? t('Modifications enregistrées. La version en ligne reste inchangée jusqu’à leur publication.')
    : t('Brouillon enregistré.'))
}
</script>
