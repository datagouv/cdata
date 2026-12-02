<!-- PROTOTYPE pages-playlists : création d’une page (P2.1-2, RG-3, RG-13, CL-7).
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
          {{ $t('La page sera créée en brouillon : vous ajouterez ensuite ses blocs.') }}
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
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ProtoPageMetaForm from '~/prototype/components/ProtoPageMetaForm.vue'
import { checkPage, cleanPage, type PageErrors } from '~/prototype/pageRules'
import { findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPageContent } from '~/prototype/types'

const route = useRoute()
const { t } = useTranslation()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))

const content = ref<OrgPageContent>({ name: '', slug: '', headline: '', blocs: [] })
const errors = ref<PageErrors>({})

function create() {
  const org = organization.value
  if (!org) return
  errors.value = checkPage(content.value, { forPublish: false }, { t, isSlugTaken: slug => store.isPageSlugTaken(org.id, slug) })
  if (Object.keys(errors.value).length) return
  const page = store.createPage(org, cleanPage(content.value))
  toast.success(t('Page « {name} » créée en brouillon.', { name: page.name }))
  // Comme une présentation pas encore configurée : on arrive directement dans l’édition
  navigateTo(`/organizations/${org.slug}/pages/${page.slug}?edit=true`)
}
</script>
