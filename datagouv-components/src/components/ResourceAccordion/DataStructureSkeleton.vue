<template>
  <!-- Mirrors DataStructure, so nothing moves when the structure replaces it: the toolbar with
       the counts on the right, the line of types, then the table, laid out by the same
       container widths. -->
  <div
    class="@container animate-pulse-placeholder"
    :class="flush ? '' : 'grid gap-4'"
    role="status"
    :aria-label="t('Chargement de la structure…')"
  >
    <div
      class="flex flex-wrap items-center gap-x-4 gap-y-2"
      :class="flush ? 'justify-between border-b border-gray-default p-2' : 'justify-end'"
    >
      <!-- The search: always in the explorer, past a dozen columns elsewhere, which the
           skeleton cannot know. -->
      <div
        v-if="flush"
        class="h-8 w-full max-w-[220px] rounded bg-gray-200"
      />
      <!-- The counts. -->
      <div class="h-5 w-40 rounded bg-gray-200" />
    </div>
    <div
      class="flex min-h-[30px] flex-wrap items-center gap-2"
      :class="{ 'box-content border-b border-gray-default p-2': flush }"
    >
      <div
        v-for="width in BADGE_WIDTHS"
        :key="width"
        class="h-6 rounded bg-gray-200"
        :class="width"
      />
    </div>
    <div
      class="overflow-hidden"
      :class="{ 'rounded border border-gray-default': !flush }"
    >
      <table class="w-full border-collapse text-sm/[22px]">
        <thead class="bg-gray-some">
          <tr>
            <th class="w-8 px-1 py-3" />
            <th class="px-3 py-3">
              <div class="h-[15px] w-28 rounded bg-gray-200" />
            </th>
            <th class="hidden px-3 py-3 @xl:table-cell">
              <div class="h-[15px] w-12 rounded bg-gray-200" />
            </th>
            <th class="px-3 py-3">
              <div class="ml-auto h-[15px] w-20 rounded bg-gray-200" />
            </th>
            <th class="hidden px-3 py-3 @xl:table-cell">
              <div class="ml-auto h-[15px] w-16 rounded bg-gray-200" />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in ROWS"
            :key="row"
            class="border-t border-gray-default"
          >
            <td class="px-1 py-1.5">
              <div class="mx-auto size-4 rounded bg-gray-200" />
            </td>
            <td class="px-3 py-2">
              <div class="h-[22px] w-40 max-w-full rounded bg-gray-200" />
              <!-- In a narrow space the type goes under the name, as in the table. -->
              <div class="mt-1 h-5 w-20 rounded bg-gray-200 @xl:hidden" />
            </td>
            <td class="hidden px-3 py-2 @xl:table-cell">
              <div class="h-6 w-20 rounded bg-gray-200" />
            </td>
            <td class="px-3 py-2">
              <div class="ml-auto h-4 w-10 rounded bg-gray-200" />
            </td>
            <td class="hidden px-3 py-2 @xl:table-cell">
              <div class="ml-auto h-4 w-12 rounded bg-gray-200" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslation } from '../../composables/useTranslation'

defineProps<{
  // As DataStructure's: in the explorer's panel, edge to edge.
  flush?: boolean
}>()

const { t } = useTranslation()

const BADGE_WIDTHS = ['w-24', 'w-20', 'w-28']
const ROWS = 8
</script>
