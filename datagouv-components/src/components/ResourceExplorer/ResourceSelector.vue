<template>
  <Popover
    ref="anchor"
    v-slot="{ open, close }"
    class="relative"
  >
    <!-- With content, the whole button (the resource's name) opens the list; without, a chevron. -->
    <PopoverButton
      v-if="$slots.default"
      class="flex w-full min-w-0 items-center gap-1.5 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-new-primary"
    >
      <slot :open />
      <span class="sr-only">{{ t('Choisir une autre ressource') }}</span>
      <RiArrowDownSLine
        class="size-4 shrink-0 text-gray-plain"
        :class="{ 'rotate-180': open }"
        aria-hidden="true"
      />
    </PopoverButton>
    <PopoverButton
      v-else
      class="inline-flex items-center justify-center size-6 rounded text-gray-plain hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-new-primary"
      :aria-label="t('Choisir une autre ressource')"
    >
      <RiArrowDownSLine
        class="size-4"
        :class="{ 'rotate-180': open }"
        aria-hidden="true"
      />
    </PopoverButton>
    <!-- Teleported: the header and the explorer clip their overflow, which hid the list. -->
    <ClientOnly>
      <Teleport to="#tooltips">
        <PopoverPanel
          v-show="open"
          ref="panel"
          static
          class="absolute z-[800] w-80 max-w-[calc(100vw_-_2rem)] bg-white border border-gray-default rounded shadow-lg p-1"
          :style="floatingStyles"
        >
          <ul class="list-none p-0 m-0 space-y-0.5 max-h-80 overflow-y-auto">
            <li
              v-for="r in resources"
              :key="r.id"
            >
              <ResourceListItem
                :resource="r"
                :dataset
                :to="resourceTo(r)"
                :replace
                :selected="r.id === selectedId"
                @click="close()"
              />
            </li>
          </ul>
        </PopoverPanel>
      </Teleport>
    </ClientOnly>
  </Popover>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/vue'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { RiArrowDownSLine } from '@remixicon/vue'
import ClientOnly from '../ClientOnly.vue'
import { useTranslation } from '../../composables/useTranslation'
import ResourceListItem from '../ResourceListItem.vue'
import type { Dataset, DatasetV2 } from '../../types/datasets'
import type { Resource } from '../../types/resources'

defineProps<{
  dataset: Dataset | DatasetV2
  resources: Resource[]
  selectedId: string
  resourceTo: (resource: Resource) => RouteLocationRaw
  replace?: boolean
}>()

const { t } = useTranslation()

const anchor = useTemplateRef<InstanceType<typeof Popover>>('anchor')
const panel = useTemplateRef<InstanceType<typeof PopoverPanel>>('panel')
const anchorEl = computed(() => anchor.value?.$el as HTMLElement | undefined)
const panelEl = computed(() => panel.value?.$el as HTMLElement | undefined)
const { floatingStyles } = useFloating(anchorEl, panelEl, {
  placement: 'bottom-start',
  middleware: [offset(4), flip(), shift({ padding: 16 })],
  whileElementsMounted: autoUpdate,
})
</script>
