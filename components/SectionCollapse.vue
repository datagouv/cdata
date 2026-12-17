<template>
  <Disclosure
    v-slot="{ open }"
    as="section"
    data-type="accordion"
    class="border-t border-y-gray-default py-2.5 last:border-b"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <MetadataTitle
        as="h2"
        class="w-full flex-none md:flex-1"
      >
        {{ title }}
      </MetadataTitle>
      <div class="flex-none flex flex-wrap items-center gap-2">
        <slot name="buttons" />
        <DisclosureButton
          :as="BrandedButton"
          color="tertiary"
          :icon="RiArrowDownSLine"
          :icon-attrs="{ class: open ? 'rotate-180 transform' : '' }"
        >
          {{ buttonText }}
        </DisclosureButton>
      </div>
    </div>
    <DisclosurePanel
      class="pt-6 pb-5"
    >
      <slot />
    </DisclosurePanel>
  </Disclosure>
</template>

<script setup lang="ts">
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/vue'
import { RiArrowDownSLine } from '@remixicon/vue'
import { BrandedButton, MetadataTitle } from '@datagouv/components-next'

defineProps<{
  buttonText: string
  title: string
}>()
</script>
