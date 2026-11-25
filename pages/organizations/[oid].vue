<!-- eslint-disable vue/no-v-html -->
<template>
  <div>
    <OrganizationBannerEditor
      v-if="organization"
      :organization="organization"
      @updated="onOrganizationUpdated"
      @refresh="refresh"
    >
      <Breadcrumb>
        <BreadcrumbItem to="/">
          {{ $t('Accueil') }}
        </BreadcrumbItem>
        <BreadcrumbItem to="/organizations">
          {{ $t('Organisations') }}
        </BreadcrumbItem>
        <BreadcrumbItem>
          {{ organization.name }}
        </BreadcrumbItem>
      </Breadcrumb>
      <div class="flex gap-3 items-center">
        <ReportModal
          v-if="!isOrganizationCertified(organization)"
          :subject="{ id: organization.id, class: 'Organization' }"
        />
      </div>
    </OrganizationBannerEditor>
    <LoadingBlock
      v-if="organization"
      v-slot="{ data: organization }"
      :status
      :data="organization"
    >
      <div class="container relative">
        <div class="bg-white p-1 rounded-sm border border-gray-default object-contain size-20 -mb-10 -mt-10 relative z-20">
          <OrganizationLogo
            :organization
            size-class="size-full"
          />
        </div>
      </div>
      <div class="bg-white">
        <div class="container pt-14 pb-4 sm:pb-6">
          <PendingReportsBanner
            :subject="{ class: 'Organization', value: organization }"
            with-object-actions
            class="mb-4"
            @refresh="refresh"
          />
          <div class="flex items-start justify-between gap-3">
            <div>
              <OrganizationBadge
                :organization
                class="mb-2"
              />
              <h1 class="leading-[1.2] font-extrabold text-gray-title mb-2.5">
                <OrganizationNameWithCertificate
                  :certifier="config.public.title"
                  :organization
                  :show-acronym="true"
                  :show-type="false"
                  color-class="text-gray-title"
                  size="xl"
                />
              </h1>
            </div>
            <EditButton
              v-if="organization.permissions.edit"
              :id="organization.id"
              type="organizations"
              color="primary"
              class="-mt-2"
            />
          </div>
          <OwnerType
            :type
            size="base"
            color="gray"
            class="text-sm sm:text-base text-gray-medium"
          />
          <ReadMore
            v-if="organization.description"
            class="mt-2.5 text-sm text-new-gray-medium leading-6"
            :wanted-height="100"
          >
            <MarkdownViewer
              :content="organization.description"
              :min-heading="3"
            />
          </ReadMore>
        </div>
        <FullPageTabs
          :links="tabLinks"
        >
          <form
            class="flex items-center"
            @submit.prevent="submitSearch"
          >
            <label
              for="org-search"
              class="sr-only"
            >
              {{ $t('Rechercher dans l\'organisation') }}
            </label>
            <div class="flex items-center h-10 w-60 sm:w-80">
              <RiSearchLine class="ml-3 shrink-0 size-4 text-new-primary" />
              <input
                id="org-search"
                v-model="searchQuery"
                type="search"
                class="bg-transparent flex-1 h-full pl-2 pr-6 text-sm sm:text-base placeholder:text-gray-medium outline-none"
                :placeholder="$t('Rechercher dans l\'organisation')"
              >
            </div>
          </form>
        </FullPageTabs>
      </div>
      <div :class="{ 'bg-white pt-5 pb-8 lg:pb-24': !isPresentationTab }">
        <NuxtPage
          v-if="organization"
          :class="{ container: !isPresentationTab }"
          :organization
          @organization-updated="onOrganizationUpdated"
        />
      </div>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import { isOrganizationCertified, LoadingBlock, MarkdownViewer, OrganizationNameWithCertificate, OwnerType, ReadMore, getOrganizationType, type Organization, OrganizationBadge, OrganizationLogo, getDescriptionShort } from '@datagouv/components-next'
import { RiSearchLine } from '@remixicon/vue'
import { useTimeoutFn } from '@vueuse/core'
import EditButton from '~/components/Buttons/EditButton.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import OrganizationBannerEditor from '~/components/Organizations/OrganizationBannerEditor.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import ReportModal from '~/components/Spam/ReportModal.vue'
import { isUserOrgAdmin, useMaybeMe } from '~/utils/auth'
import { keepScrollWithinPage } from '~/utils/scroll'
import { usePrototypeStore } from '~/prototype/store' // PROTOTYPE pages-playlists

definePageMeta({
  scrollToTop: keepScrollWithinPage,
})

const config = useRuntimeConfig()
const route = useRoute()
const me = useMaybeMe()
const { t } = useTranslation()

const url = computed(() => `/api/1/organizations/${route.params.oid}/`)
const { data: organization, status, refresh } = await useAPI<Organization>(url, { showErrorPage: true, redirectOnSlug: 'oid' })

// A presentation is offered to the public only once published. The publication
// date lives in the default mask, so we read it straight from the organization
// instead of fetching the (heavy) blocs here — those are lazy-loaded on the
// presentation page itself.
const hasPresentation = computed(() => isOrganizationPresentationPublished(organization.value?.presentation_blocs_published_at))
const canEditPresentation = computed(() => isUserOrgAdmin(me.value, organization.value))
// Hidden from non-admins until configured; always available to org admins so they
// can create it.
const showPresentationTab = computed(() => hasPresentation.value || canEditPresentation.value)
// PROTOTYPE pages-playlists : une page d’organisation occupe toute la largeur, comme la présentation (ligne d’origine : endsWith('/presentation') seul)
const isPresentationTab = computed(() => route.path.endsWith('/presentation') || /\/organizations\/[^/]+\/pages\/[^/]+\/?$/.test(route.path))

// The presentation page saves the org on its own fetch and hands back the saved
// version; swap it in so the header CTA, tabs… update without a reload.
function onOrganizationUpdated(updated: Organization) {
  organization.value = updated
}

// PROTOTYPE pages-playlists : nombre de pages et de playlists publiées, lu dans la couche simulée
const protoStore = usePrototypeStore()
const publishedPagesAndPlaylists = computed(() => organization.value ? protoStore.listPages(organization.value.id).length + protoStore.listPlaylists(organization.value.id).length : 0)

const tabLinks = computed(() => {
  const oid = route.params.oid
  return [
    ...(showPresentationTab.value ? [{ label: t('Présentation'), href: `/organizations/${oid}/presentation` }] : []),
    { label: t('Jeux de données'), href: `/organizations/${oid}/datasets`, count: organization.value?.metrics.datasets },
    { label: t('API'), href: `/organizations/${oid}/dataservices`, count: organization.value?.metrics.dataservices },
    { label: t('Réutilisations'), href: `/organizations/${oid}/reuses`, count: organization.value?.metrics.reuses },
    // PROTOTYPE pages-playlists : onglet des pages et playlists publiées (P3.1, RG-5)
    ...(publishedPagesAndPlaylists.value ? [{ label: t('Pages et playlists'), href: `/organizations/${oid}/playlists`, count: publishedPagesAndPlaylists.value }] : []),
    { label: t('Informations'), href: `/organizations/${oid}/information` },
  ]
})

const title = computed(() => `Organisation - ${organization.value?.name} | ${config.public.title}`)
const robots = computed(() => organization.value && !organization.value.metrics.dataservices && !organization.value.metrics.datasets && !organization.value.metrics.reuses ? 'noindex, nofollow' : 'all')
const description = computed(() => normalizeSeoDescription(organization.value ? getDescriptionShort(organization.value) : undefined))

useSeoMeta({
  title,
  robots,
  description,
})
defineOgImage('ObjectPage.takumi', {
  orgName: organization.value?.name,
  orgLogo: organization.value?.logo_thumbnail ?? null,
  datasets: organization.value?.metrics?.datasets ?? 0,
  dataservices: organization.value?.metrics?.dataservices ?? 0,
  reuses: organization.value?.metrics?.reuses ?? 0,
})
await useJsonLd('organization', route.params.oid as string)

const type = computed(() => organization.value ? getOrganizationType(organization.value) : 'other')

const searchQuery = ref((route.query.q as string) || '')
const searchPath = computed(() => `/organizations/${route.params.oid}/search`)

const currentSearchType = computed(() => {
  const path = route.path
  if (path.endsWith('/dataservices')) return 'dataservices'
  if (path.endsWith('/reuses')) return 'reuses'
  return 'datasets'
})

function submitSearch() {
  const q = searchQuery.value.trim()
  if (q) {
    navigateTo({ path: searchPath.value, query: { q, type: currentSearchType.value } })
  }
}

// Debounce typing-driven navigation to /search, but navigate immediately when
// clearing — debouncing a clear adds perceived latency for nothing, and the
// explicit cancel() avoids a latent bug where typing "foo" then clearing
// within 300ms would still fire the search navigation after the clear.
const { start: scheduleSearch, stop: cancelSearch } = useTimeoutFn(() => {
  navigateTo({ path: searchPath.value, query: { q: searchQuery.value.trim(), type: currentSearchType.value } })
}, 300, { immediate: false })

watch(searchQuery, (value) => {
  cancelSearch()
  if (value.trim()) {
    scheduleSearch()
  }
  else if (route.path.endsWith('/search')) {
    navigateTo({ path: `/organizations/${route.params.oid}` })
  }
})
</script>
