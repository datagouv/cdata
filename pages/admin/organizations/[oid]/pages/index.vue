<template>
  <div>
    <AdminBreadcrumb>
      <BreadcrumbItem>{{ $t('Pages') }}</BreadcrumbItem>
    </AdminBreadcrumb>

    <h1 class="font-extrabold text-2xl text-gray-title mb-5">
      {{ $t('Pages') }}
    </h1>
    <div
      v-if="pageData?.total"
      class="flex flex-wrap gap-x-4 gap-y-2 items-center justify-between"
    >
      <h2 class="text-sm font-bold uppercase m-0">
        {{ $t('{n} pages | {n} page | {n} pages', pageData.total) }}
      </h2>
      <BrandedButton
        size="xs"
        :icon="RiAddLine"
        :href="newPageUrl"
      >
        {{ $t('Créer une page') }}
      </BrandedButton>
    </div>

    <LoadingBlock
      v-slot="{ data: loaded }"
      :status
      :data="pageData"
    >
      <div v-if="loaded.total">
        <AdminTable>
          <thead>
            <tr>
              <AdminTableTh scope="col">
                {{ $t('Titre') }}
              </AdminTableTh>
              <AdminTableTh scope="col">
                {{ $t('Statut') }}
              </AdminTableTh>
              <AdminTableTh scope="col">
                {{ $t('Mis à jour le') }}
              </AdminTableTh>
              <AdminTableTh scope="col">
                {{ $t('Action') }}
              </AdminTableTh>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="post in loaded.data"
              :key="post.id"
            >
              <td>
                <CdataLink
                  :to="post.page"
                  class="link"
                >
                  {{ post.name }}
                </CdataLink>
              </td>
              <td>
                <Badge
                  size="xs"
                  :tone="post.published ? 'primary' : 'neutral'"
                >
                  {{ post.published ? $t('Publiée') : $t('Brouillon') }}
                </Badge>
              </td>
              <td><FormattedDate :date="post.last_modified" /></td>
              <td>
                <template v-if="post.permissions.edit">
                  <BrandedButton
                    size="xs"
                    color="tertiary"
                    :href="`${absoluteUrlToRelative(post.page)}?edit=true`"
                    :icon="RiPencilLine"
                    icon-only
                    :title="$t('Modifier le contenu')"
                  />
                  <BrandedButton
                    size="xs"
                    color="tertiary"
                    :href="`/admin/organizations/${route.params.oid}/pages/${post.id}`"
                    :icon="RiSettings3Line"
                    icon-only
                    :title="$t('Paramètres')"
                  />
                </template>
              </td>
            </tr>
          </tbody>
        </AdminTable>
        <Pagination
          :page
          :page-size="pageSize"
          :total-results="loaded.total"
          @change="(changedPage: number) => page = changedPage"
        />
      </div>
      <div
        v-else
        class="flex flex-col items-center"
      >
        <img
          src="/illustrations/journal.svg"
          class="h-20"
          alt=""
        >
        <p class="fr-text--bold fr-my-3v">
          {{ $t('Votre organisation n’a pas encore de page') }}
        </p>
        <p class="text-sm text-gray-medium mb-4 max-w-prose text-center text-pretty">
          {{ $t('Une page raconte vos données : un sujet, une démarche, des jeux de données mis en avant. Elle est publiée sur la page de votre organisation.') }}
        </p>
        <BrandedButton
          :icon="RiAddLine"
          :href="newPageUrl"
        >
          {{ $t('Créer une page') }}
        </BrandedButton>
      </div>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, FormattedDate, LoadingBlock, Pagination, type Organization, type PaginatedArray } from '@datagouv/components-next'
import { RiAddLine, RiPencilLine, RiSettings3Line } from '@remixicon/vue'
import { useRouteQuery } from '@vueuse/router'
import AdminTable from '~/components/AdminTable/Table/AdminTable.vue'
import AdminTableTh from '~/components/AdminTable/Table/AdminTableTh.vue'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import type { Post } from '~/types/posts'

const props = defineProps<{
  organization: Organization
}>()

const route = useRoute()
const absoluteUrlToRelative = useAbsoluteUrlToRelative()

const newPageUrl = computed(() => `/admin/organizations/${route.params.oid}/pages/new`)

const page = useRouteQuery('page', 1, { transform: Number })
const pageSize = 20

const { data: pageData, status } = await useAPI<PaginatedArray<Post>>('/api/1/posts/', {
  lazy: true,
  query: computed(() => ({
    // The id, which the API expects: the URL may hold the slug of the organization
    organization: props.organization.id,
    with_drafts: true,
    sort: '-created_at',
    page: page.value,
    page_size: pageSize,
  })),
})
</script>
