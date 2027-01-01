<template>
  <div>
    <LoadingBlock
      v-slot="{ data: loaded }"
      :status
      :data="results"
    >
      <p class="text-sm font-bold mb-4">
        {{ $t('{n} pages | {n} page | {n} pages', loaded.total) }}
      </p>
      <p
        v-if="!loaded.total"
        class="text-sm text-gray-medium"
      >
        {{ $t('Cette organisation n’a publié aucune page.') }}
      </p>
      <ul
        v-else-if="loaded.data.length"
        class="space-y-4 p-0 list-none"
      >
        <li
          v-for="post in loaded.data"
          :key="post.id"
          class="p-0"
        >
          <PostCard :post />
        </li>
      </ul>
      <Pagination
        v-if="loaded.total > pageSize"
        :page
        :page-size="pageSize"
        :total-results="loaded.total"
        class="mt-4"
        @change="(p: number) => page = p"
      />
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import { LoadingBlock, Pagination, PostCard, type Organization, type PaginatedArray, type Post } from '@datagouv/components-next'
import { useRouteQuery } from '@vueuse/router'

const props = defineProps<{
  organization: Organization
}>()

const page = useRouteQuery('page', 1, { transform: Number })
const pageSize = 20

const { data: results, status } = await useAPI<PaginatedArray<Post>>('/api/1/posts/', {
  query: computed(() => ({
    organization: props.organization.id,
    page: page.value,
    page_size: pageSize,
  })),
  lazy: true,
})

showErrorWhenPageOutOfRange(page.value, pageSize, results.value?.total)
</script>
