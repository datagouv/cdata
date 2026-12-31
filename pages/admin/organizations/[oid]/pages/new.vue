<template>
  <div>
    <AdminBreadcrumb>
      <BreadcrumbItem :to="`/admin/organizations/${route.params.oid}/pages`">
        {{ $t('Pages') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ $t('Nouvelle page') }}</BreadcrumbItem>
    </AdminBreadcrumb>

    <h1 class="font-extrabold text-2xl text-gray-title mb-5">
      {{ $t('Nouvelle page') }}
    </h1>

    <DescribeOrganizationPage
      v-model="form"
      :submit-label="$t('Créer la page')"
      :published="false"
      creation
      :loading
      @submit="create"
    />
  </div>
</template>

<script setup lang="ts">
import { toast, type Organization } from '@datagouv/components-next'
import { v4 as uuidv4 } from 'uuid'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DescribeOrganizationPage from '~/components/OrganizationPages/DescribeOrganizationPage.vue'
import type { PageBloc } from '~/types/pages'
import type { OrganizationPageForm, Post } from '~/types/posts'

const props = defineProps<{
  organization: Organization
}>()

const route = useRoute()
const { $api } = useNuxtApp()
const { t } = useTranslation()
const absoluteUrlToRelative = useAbsoluteUrlToRelative()

const form = ref<OrganizationPageForm>({ name: '', headline: '', image: null })
const loading = ref(false)

async function create(values: OrganizationPageForm) {
  loading.value = true
  try {
    // The page is shown without a header: its first title bloc is its title. It starts with one,
    // from the title and the description, which then live their own lives.
    const firstSection: PageBloc = {
      class: 'SectionBloc',
      id: uuidv4(),
      color: null,
      blocs: [{ class: 'TitleBloc', id: uuidv4(), width: null, title: values.name, subtitle: values.headline || null }],
    }
    const page = await $api<Post>('/api/1/posts/', {
      method: 'POST',
      body: {
        // The id, which the API expects: the URL may hold the slug of the organization
        organization: props.organization.id,
        kind: 'page',
        body_type: 'blocs',
        name: values.name,
        headline: values.headline,
        blocs: [firstSection],
      },
    })
    if (values.image && typeof values.image !== 'string') {
      try {
        await uploadPostImage(page.id, values.image)
      }
      catch {
        toast.warning(t('Page créée sans couverture. Réessayez de l’ajouter dans les paramètres.'))
      }
    }
    await navigateTo({ path: absoluteUrlToRelative(page.page), query: { edit: 'true' } })
  }
  finally {
    loading.value = false
  }
}
</script>
