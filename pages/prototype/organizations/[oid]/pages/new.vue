<!-- PROTOTYPE pages-playlists : création d’une page (P2.1-2, RG-3, écart RG-13).
     La page naît en brouillon avec son titre et son URL ; ses blocs se composent ensuite sur la page elle-même, comme la présentation d’organisation. -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem :to="`/prototype/organizations/${route.params.oid}/pages`">
        {{ $t('Pages') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ $t('Nouvelle page') }}</BreadcrumbItem>
    </Breadcrumb>
    <h1 class="font-extrabold text-2xl text-gray-title mb-5">
      {{ $t('Nouvelle page') }}
    </h1>

    <SimpleBanner
      v-if="!organization || !isMember"
      type="gray"
    >
      {{ $t('Seuls les membres de l’organisation peuvent créer ses pages. Changez d’organisation dans « Je suis membre de… ».') }}
    </SimpleBanner>

    <form
      v-else
      class="space-y-6"
      novalidate
      @submit.prevent="create"
    >
      <ProtoPageMetaForm
        v-model="content"
        :organization
        :errors
      />
      <div class="flex flex-wrap items-center justify-end gap-4">
        <p class="text-sm text-gray-medium m-0">
          {{ $t('La page sera créée en brouillon, avec son titre en tête : vous ajouterez ensuite ses blocs.') }}
        </p>
        <BrandedButton type="submit">
          {{ $t('Créer la page') }}
        </BrandedButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, SimpleBanner } from '@datagouv/components-next'
import { toast } from 'vue-sonner'
import { v4 as uuidv4 } from 'uuid'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ProtoPageMetaForm from '~/prototype/components/ProtoPageMetaForm.vue'
import { checkPage, cleanPage, pageSlug, randomSlugSuffix, type PageErrors } from '~/prototype/pageRules'
import { findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPageContent } from '~/prototype/types'

const route = useRoute()
const { t } = useTranslation()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))

const content = ref<OrgPageContent>({ name: '', slug: '', headline: '', image: null, blocs: [] })
const errors = ref<PageErrors>({})

// L’adresse suit le titre jusqu’à la création, avec un suffixe tiré une fois pour toutes
const suffix = randomSlugSuffix()
watch(() => content.value.name, (name) => {
  content.value.slug = name.trim() ? pageSlug(name, suffix) : ''
}, { immediate: true })

function create() {
  const org = organization.value
  if (!org) return
  errors.value = checkPage(content.value, { forPublish: false }, { t })
  if (Object.keys(errors.value).length) return
  // Page pleine, comme les pages éditoriales : le premier bloc titre est le titre de la page.
  // La page naît avec une section qui le porte, reprenant le titre et l’entête saisis.
  const cleaned = cleanPage(content.value)
  const firstSection = { class: 'SectionBloc', id: uuidv4(), color: null, blocs: [{ class: 'TitleBloc', id: uuidv4(), width: null, title: cleaned.name, subtitle: cleaned.headline || null }] }
  const page = store.createPage(org, { ...cleaned, blocs: [firstSection] as unknown as OrgPageContent['blocs'] })
  toast.success(t('Page « {name} » créée en brouillon.', { name: page.name }))
  // Comme une présentation pas encore configurée : on arrive directement dans l’édition
  navigateTo(`/organizations/${org.slug}/pages/${page.slug}?edit=true`)
}
</script>
