<!-- PROTOTYPE pages-playlists : liste des pages de l’organisation, côté membres (P2, RG-2, RG-3, RG-4). -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem>{{ $t('Pages') }}</BreadcrumbItem>
    </Breadcrumb>
    <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
      <h1 class="font-extrabold text-2xl text-gray-title m-0">
        {{ $t('Pages') }}
      </h1>
      <BrandedButton
        v-if="isMember"
        size="xs"
        :icon="RiAddLine"
        :href="`/prototype/organizations/${route.params.oid}/pages/new`"
      >
        {{ $t('Créer une page') }}
      </BrandedButton>
    </div>

    <!-- RG-2 : la gestion est réservée aux membres de l’organisation -->
    <SimpleBanner
      v-if="!organization"
      type="danger"
    >
      {{ $t('Cette organisation ne fait pas partie du scénario du prototype.') }}
    </SimpleBanner>
    <SimpleBanner
      v-else-if="!isMember"
      type="gray"
    >
      {{ $t('Vous n’êtes pas membre de {organization} : vous ne pouvez pas gérer ses pages. Changez d’organisation dans « Je suis membre de… ».', { organization: organization.name }) }}
    </SimpleBanner>

    <template v-else>
      <h2 class="text-sm font-bold uppercase mb-3">
        {{ $t('{n} pages | {n} page | {n} pages', pages.length) }}
      </h2>
      <AdminTable v-if="pages.length">
        <thead>
          <tr>
            <AdminTableTh scope="col">
              {{ $t('Titre de la page') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Statut') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Sections') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Modifiée le') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Actions') }}
            </AdminTableTh>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="page in pages"
            :key="page.id"
          >
            <td>
              <NuxtLink
                class="fr-link fr-reset-link"
                :to="pageUrl(page)"
              >
                <TextClamp
                  :text="page.draft?.name ?? page.name"
                  :auto-resize="true"
                  :max-lines="2"
                />
              </NuxtLink>
            </td>
            <td>
              <div class="flex flex-wrap gap-1">
                <!-- RG-3 : brouillon ou publié ; RG-4 : brouillon de version d’un contenu publié -->
                <Badge
                  v-if="page.published"
                  size="xs"
                  tone="success"
                  medium
                >
                  {{ $t('Publiée') }}
                </Badge>
                <Badge
                  v-else
                  size="xs"
                  tone="neutral"
                  medium
                >
                  {{ $t('Brouillon') }}
                </Badge>
                <Badge
                  v-if="page.published && page.draft"
                  size="xs"
                  tone="warning"
                  medium
                >
                  {{ $t('Modifications non publiées') }}
                </Badge>
              </div>
            </td>
            <td class="font-mono text-right">
              {{ (page.draft ?? page).blocs.length }}
            </td>
            <td>
              <FormattedDate :date="page.last_modified" />
            </td>
            <td>
              <!-- Le contenu se modifie sur la page elle-même, comme la présentation d’organisation -->
              <BrandedButton
                size="xs"
                color="tertiary"
                :href="`${pageUrl(page)}?edit=true`"
                :icon="RiPencilLine"
                :title="$t('Modifier le contenu')"
                icon-only
                keep-margins-even-without-borders
              />
              <BrandedButton
                size="xs"
                color="tertiary"
                :href="settingsUrl(page)"
                :icon="RiSettings3Line"
                :title="$t('Paramètres')"
                icon-only
                keep-margins-even-without-borders
              />
            </td>
          </tr>
        </tbody>
      </AdminTable>
      <div
        v-else
        class="flex flex-col items-center mt-6 mb-3"
      >
        <p class="fr-text--bold fr-my-3v">
          {{ $t('Votre organisation n’a pas encore de page.') }}
        </p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, FormattedDate, SimpleBanner } from '@datagouv/components-next'
import { RiAddLine, RiPencilLine, RiSettings3Line } from '@remixicon/vue'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import AdminTable from '~/components/AdminTable/Table/AdminTable.vue'
import AdminTableTh from '~/components/AdminTable/Table/AdminTableTh.vue'
import { findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { OrgPage } from '~/prototype/types'

const route = useRoute()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))

// Vue membre : brouillons compris (RG-3)
const pages = computed(() => store.listPages(route.params.oid as string, { includeDrafts: true }))

function pageUrl(page: OrgPage) {
  return `/organizations/${page.organization.slug}/pages/${page.slug}`
}

function settingsUrl(page: OrgPage) {
  return `/prototype/organizations/${page.organization.id}/pages/${page.id}`
}
</script>
