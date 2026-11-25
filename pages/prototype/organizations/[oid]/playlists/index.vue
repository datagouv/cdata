<!-- PROTOTYPE pages-playlists : liste des playlists de l’organisation, côté membres (RG-2, RG-3, RG-4). -->
<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem>{{ $t('Prototype') }}</BreadcrumbItem>
      <BreadcrumbItem>{{ organization?.name }}</BreadcrumbItem>
      <BreadcrumbItem>{{ $t('Playlists') }}</BreadcrumbItem>
    </Breadcrumb>
    <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
      <h1 class="font-extrabold text-2xl text-gray-title m-0">
        {{ $t('Playlists') }}
      </h1>
      <BrandedButton
        v-if="isMember"
        size="xs"
        :icon="RiAddLine"
        :href="`/prototype/organizations/${route.params.oid}/playlists/new`"
      >
        {{ $t('Créer une playlist') }}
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
      {{ $t('Vous n’êtes pas membre de {organization} : vous ne pouvez pas gérer ses playlists. Changez d’organisation dans « Je suis membre de… ».', { organization: organization.name }) }}
    </SimpleBanner>

    <template v-else>
      <h2 class="text-sm font-bold uppercase mb-3">
        {{ $t('{n} playlists | {n} playlist | {n} playlists', playlists.length) }}
      </h2>
      <AdminTable v-if="playlists.length">
        <thead>
          <tr>
            <AdminTableTh scope="col">
              {{ $t('Titre de la playlist') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Statut') }}
            </AdminTableTh>
            <AdminTableTh scope="col">
              {{ $t('Éléments') }}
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
            v-for="playlist in playlists"
            :key="playlist.id"
          >
            <td>
              <NuxtLink
                class="fr-link fr-reset-link"
                :to="editUrl(playlist)"
              >
                <TextClamp
                  :text="playlist.draft?.name ?? playlist.name"
                  :auto-resize="true"
                  :max-lines="2"
                />
              </NuxtLink>
            </td>
            <td>
              <div class="flex flex-wrap gap-1">
                <!-- RG-3 : brouillon ou publié ; RG-4 : brouillon de version d’un contenu publié -->
                <Badge
                  v-if="playlist.published"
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
                  v-if="playlist.published && playlist.draft"
                  size="xs"
                  tone="warning"
                  medium
                >
                  {{ $t('Modifications non publiées') }}
                </Badge>
              </div>
            </td>
            <td class="font-mono text-right">
              {{ (playlist.draft ?? playlist).elements.length }}
            </td>
            <td>
              <FormattedDate :date="playlist.last_modified" />
            </td>
            <td>
              <BrandedButton
                v-if="playlist.published"
                size="xs"
                color="tertiary"
                :href="`/organizations/${playlist.organization.slug}/playlists/${playlist.slug}`"
                :icon="RiEyeLine"
                :title="$t('Voir la version en ligne')"
                icon-only
                keep-margins-even-without-borders
              />
              <BrandedButton
                size="xs"
                color="tertiary"
                :href="editUrl(playlist)"
                :icon="RiPencilLine"
                :title="$t('Modifier')"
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
          {{ $t('Votre organisation n’a pas encore de playlist.') }}
        </p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, FormattedDate, SimpleBanner } from '@datagouv/components-next'
import { RiAddLine, RiEyeLine, RiPencilLine } from '@remixicon/vue'
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import AdminTable from '~/components/AdminTable/Table/AdminTable.vue'
import AdminTableTh from '~/components/AdminTable/Table/AdminTableTh.vue'
import { findProtoOrganization, usePrototypeStore } from '~/prototype/store'
import type { Playlist } from '~/prototype/types'

const route = useRoute()
const store = usePrototypeStore()

const organization = computed(() => findProtoOrganization(route.params.oid as string))
const isMember = computed(() => store.isMemberOf(route.params.oid as string))

// Vue membre : brouillons compris (RG-3)
const playlists = computed(() => store.listPlaylists(route.params.oid as string, { includeDrafts: true }))

function editUrl(playlist: Playlist) {
  return `/prototype/organizations/${playlist.organization.slug}/playlists/${playlist.id}`
}
</script>
