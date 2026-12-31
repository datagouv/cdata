<template>
  <Popover
    v-slot="{ open, close }"
    class="size-4"
  >
    <!-- Stretch the hit area over the whole title while the sidebar is hidden. -->
    <PopoverButton
      ref="anchor"
      class="absolute inset-0 flex items-center justify-end bg-transparent text-gray-plain hover:bg-transparent active:bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-new-primary"
      :aria-label="`${title} — ${t('Choisir une autre ressource')}`"
    >
      <RiArrowDownSLine
        class="size-4"
        :class="{ 'rotate-180': open }"
        aria-hidden="true"
      />
    </PopoverButton>
    <PopoverPanel
      ref="panel"
      class="z-[800] w-80 max-w-[calc(100vw_-_2rem)] overflow-y-auto bg-white border border-gray-default rounded shadow-lg p-1"
      :style="floatingStyles"
    >
      <ResourceGroups
        :pagination
        :dataset
        :resource-to
        :selected-id
        @select="close()"
      />
    </PopoverPanel>
  </Popover>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { autoUpdate, flip, offset, shift, size, useFloating } from '@floating-ui/vue'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { RiArrowDownSLine } from '@remixicon/vue'
import { useTranslation } from '../../composables/useTranslation'
import ResourceGroups from './ResourceGroups.vue'
import type { Dataset, DatasetV2 } from '../../types/datasets'
import type { Resource, ResourcePagination } from '../../types/resources'

defineProps<{
  dataset: Dataset | DatasetV2
  pagination: ResourcePagination
  selectedId: string
  title: string
  resourceTo: (resource: Resource) => RouteLocationRaw
}>()

const { t } = useTranslation()

const anchor = useTemplateRef<InstanceType<typeof PopoverButton>>('anchor')
const panel = useTemplateRef<InstanceType<typeof PopoverPanel>>('panel')
// Escape the viewer's overflow while keeping the links next in the tab order.
const { floatingStyles } = useFloating(anchor, panel, {
  strategy: 'fixed',
  placement: 'bottom-start',
  middleware: [
    offset(4),
    flip(),
    shift({ padding: 16 }),
    size({
      padding: 8,
      apply({ availableHeight, elements }) {
        elements.floating.style.maxHeight = `min(20rem, ${Math.max(0, availableHeight)}px)`
      },
    }),
  ],
  whileElementsMounted: autoUpdate,
})
</script>
