<!-- The page of an organization lives under its URL, but stands on its own, as the edito pages
     do: no banner nor tabs of the organization. Hence outside `organizations/[oid]/`, whose
     files all render inside `organizations/[oid].vue`. -->
<template>
  <div v-if="post && organization">
    <div
      v-if="canEdit"
      class="container pt-5"
    >
      <div class="flex flex-wrap items-center justify-end gap-2 mb-4">
        <SegmentedControl
          v-model="mode"
          :options="[
            { value: 'edit', label: $t('Modifier'), icon: RiEditLine },
            { value: 'preview', label: $t('Prévisualiser'), icon: RiEyeLine },
          ]"
        />
        <BrandedButton
          size="xs"
          color="secondary"
          :icon="RiSettings3Line"
          :href="settingsUrl"
        >
          {{ $t('Paramètres') }}
        </BrandedButton>
      </div>
      <SimpleBanner
        v-if="missingHeadline"
        type="warning"
        class="mb-4"
      >
        <p class="mb-2">
          {{ $t('Page enregistrée en brouillon : elle ne peut pas être publiée sans description. Ajoutez une description dans les paramètres de la page, puis publiez-la.') }}
        </p>
        <BrandedButton
          size="xs"
          color="secondary"
          :href="settingsUrl"
        >
          {{ $t('Ouvrir les paramètres') }}
        </BrandedButton>
      </SimpleBanner>
      <SimpleBanner
        v-else-if="!post.published"
        type="neutral"
        class="mb-4"
      >
        {{ isEditing
          ? $t('Brouillon : seuls les membres de l’organisation voient cette page. Pour la publier, activez « Visible par le public » dans la barre du bas, puis sauvegardez.')
          : $t('Brouillon : seuls les membres de l’organisation voient cette page. Pour la publier, cliquez sur « Modifier », activez « Visible par le public » dans la barre du bas, puis sauvegardez.') }}
      </SimpleBanner>
    </div>
    <div class="container">
      <PendingReportsBanner
        :subject="{ class: 'Post', value: post }"
        with-object-actions
        class="mt-4"
        @refresh="refresh"
      />
    </div>

    <EditoBlocs
      :blocs="post.blocs"
      :editable="canEdit"
      hide-edit-button
      untitled
      for-organization
      :empty-cta-label="$t('Composer la page')"
      :on-save="onSave"
    >
      <template #breadcrumb>
        <Breadcrumb>
          <BreadcrumbItem to="/">
            {{ $t('Accueil') }}
          </BreadcrumbItem>
          <BreadcrumbItem to="/organizations">
            {{ $t('Organisations') }}
          </BreadcrumbItem>
          <BreadcrumbItem :to="`/organizations/${organization.slug}`">
            {{ organization.name }}
          </BreadcrumbItem>
          <BreadcrumbItem :to="`/organizations/${organization.slug}/pages`">
            {{ $t('Pages') }}
          </BreadcrumbItem>
          <BreadcrumbItem>{{ post.name }}</BreadcrumbItem>
        </Breadcrumb>
        <!-- Who publishes the page and when, right above its title, as in the header of a topic -->
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-6">
          <div class="flex gap-2 items-center">
            <div class="bg-white p-1 rounded-xs border border-gray-default">
              <OrganizationLogo
                :organization
                size-class="size-8"
              />
            </div>
            <CdataLink
              class="link block"
              :to="`/organizations/${organization.slug}`"
            >
              <OrganizationNameWithCertificate :organization />
            </CdataLink>
          </div>
          <TranslationT
            v-if="post.published"
            tag="p"
            class="text-sm text-gray-medium m-0"
            keypath="Mise à jour le {date}"
          >
            <template #date>
              <FormattedDate :date="post.last_modified" />
            </template>
          </TranslationT>
          <p
            v-else
            class="text-sm text-gray-medium m-0"
          >
            {{ $t('Pas encore publiée') }}
          </p>
          <ReportModal
            v-if="!isOrganizationCertified(organization)"
            class="ml-auto"
            :subject="{ id: post.id, class: 'Post' }"
          />
        </div>
      </template>
      <template #save-extra>
        <ToggleSwitch
          v-model="wantPublished"
          :label="$t('Visible par le public')"
          :label-true="$t('Sera publiée')"
          :label-false="$t('Restera en brouillon')"
        />
      </template>
    </EditoBlocs>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, FormattedDate, isOrganizationCertified, OrganizationLogo, OrganizationNameWithCertificate, SegmentedControl, SimpleBanner, toast, TranslationT, type Organization } from '@datagouv/components-next'
import { RiEditLine, RiEyeLine, RiSettings3Line } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ToggleSwitch from '~/components/Form/ToggleSwitch.vue'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import ReportModal from '~/components/Spam/ReportModal.vue'
import type { PageBloc } from '~/types/pages'
import type { Post } from '~/types/posts'

definePageMeta({
  path: '/organizations/:oid/pages/:slug',
})

const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()
const { t } = useTranslation()
const absoluteUrlToRelative = useAbsoluteUrlToRelative()

const { data: organization } = await useAPI<Organization>(() => `/api/1/organizations/${route.params.oid}/`, { showErrorPage: true })
// udata prefixes the slug of an organization page with the id of the organization, which the
// URL leaves out.
const { data: post, refresh } = await useAPI<Post>(
  () => `/api/1/posts/${organization.value?.id}-${route.params.slug}/`,
  { showErrorPage: true, immediate: Boolean(organization.value) },
)

// The page of a deleted organization has no address, and stays as it is until the organization
// is purged: only sysadmins still read it, and nothing on it can be changed.
if (post.value && post.value.organization?.id !== organization.value?.id) {
  showError({ statusCode: 404, statusMessage: 'Page Not Found' })
}
else if (post.value?.page) {
  await redirectToCanonicalPost(post.value, route)
}
const canEdit = computed(() => !!post.value?.permissions.edit && !!post.value.page)

const settingsUrl = computed(() => post.value && organization.value ? `/admin/organizations/${organization.value.id}/pages/${post.value.id}` : '')

const isEditing = computed(() => route.query.edit === 'true')
const mode = computed({
  get: () => (isEditing.value ? 'edit' : 'preview'),
  set: (value: string) => {
    router.push({ query: { ...route.query, edit: value === 'edit' ? 'true' : undefined } })
  },
})

// The publication toggle reflects the current state each time the composer opens, as on the
// presentation of an organization; saving applies it with the blocs.
const wantPublished = ref(false)
// Shown once the composer is closed, until it is opened again
const missingHeadline = ref(false)
watch(isEditing, (editing) => {
  if (!editing) return
  missingHeadline.value = false
  wantPublished.value = !!post.value?.published
}, { immediate: true })

async function onSave(blocs: Array<PageBloc>) {
  if (!post.value) return
  const url = `/api/1/posts/${post.value.id}/`
  // A PUT on a published page goes live immediately. Hide it before writing draft content.
  if (!wantPublished.value && post.value.published) {
    post.value = await $api<Post>(`${url}publish/`, { method: 'DELETE' })
  }
  post.value = await $api<Post>(url, { method: 'PUT', body: { blocs } })
  // Save the draft before sending the author to the settings to add a description.
  missingHeadline.value = wantPublished.value && !post.value.headline
  if (missingHeadline.value) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  if (wantPublished.value && !post.value.published) {
    post.value = await $api<Post>(`${url}publish/`, { method: 'POST' })
  }
  toast.success(t('Page sauvegardée'))
}

useSeoMeta({
  title: () => post.value && organization.value ? `${post.value.name} - ${organization.value.name}` : undefined,
  description: () => normalizeSeoDescription(post.value?.headline),
  robots: () => post.value?.published ? 'all' : 'noindex, nofollow',
})
defineOgImage('MainPage.takumi', {
  title: post.value?.name,
  uri: post.value?.page ? absoluteUrlToRelative(post.value.page) : undefined,
})
</script>
