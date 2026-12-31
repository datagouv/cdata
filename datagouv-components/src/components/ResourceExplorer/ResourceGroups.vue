<template>
  <section
    v-for="group in pagination.groups"
    :key="group.type"
    class="space-y-0.5"
  >
    <p class="px-1 py-2 text-[13px] font-medium leading-4 text-gray-medium">
      {{ getResourceLabel(group.type, group.total) }}
    </p>
    <ResourceListItem
      v-for="resource in group.items"
      :key="resource.id"
      :resource
      :dataset
      :to="resourceTo(resource)"
      :selected="resource.id === selectedId"
      :expanded
      @click="$emit('select')"
    />
    <button
      v-if="group.items.length < group.total"
      type="button"
      :disabled="pagination.loadingType !== null"
      class="flex w-full items-center gap-1 px-1 py-1 text-left text-[14px] text-blue-default hover:underline disabled:cursor-default disabled:no-underline"
      @click="loadMore($event, group.type)"
    >
      <RiLoader5Line
        v-if="pagination.loadingType === group.type"
        class="size-3.5 shrink-0 animate-spin"
      />
      {{ t('Charger plus…') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { nextTick } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { RiLoader5Line } from '@remixicon/vue'
import ResourceListItem from '../ResourceListItem.vue'
import { getResourceLabel } from '../../functions/resources'
import { useTranslation } from '../../composables/useTranslation'
import type { Dataset, DatasetV2 } from '../../types/datasets'
import type { Resource, ResourcePagination, ResourceType } from '../../types/resources'

const props = defineProps<{
  dataset: Dataset | DatasetV2
  pagination: ResourcePagination
  selectedId: string | null
  resourceTo: (resource: Resource) => RouteLocationRaw
  expanded?: boolean
}>()

defineEmits<{ select: [] }>()
const { t } = useTranslation()

async function loadMore(event: MouseEvent, type: ResourceType) {
  const button = event.currentTarget as HTMLButtonElement
  const lastLink = button.previousElementSibling
  await props.pagination.loadMore(type)
  // The disabled button loses focus, and Tab would skip the links inserted before it.
  if (event.detail !== 0) return
  await nextTick()
  if (document.activeElement === document.body || document.activeElement === button) {
    const next = lastLink?.nextElementSibling
    if (next instanceof HTMLElement) next.focus()
  }
}
</script>
