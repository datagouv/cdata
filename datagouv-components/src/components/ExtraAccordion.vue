<template>
  <!-- Hidden when there are no extras, like any empty metadata. -->
  <Disclosure
    v-if="extra && Object.keys(extra).length"
    v-slot="{ open }"
    as="div"
  >
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <MetadataTitle :as="titleLevel">
          {{ titleText }}
        </MetadataTitle>
      </div>
      <div class="flex items-center gap-2">
        <slot name="buttons" />
        <DisclosureButton
          :as="BrandedButton"
          color="tertiary"
          :icon="open ? RiArrowUpSLine : RiArrowDownSLine"
        >
          {{ buttonText }}

          <span
            v-if="open"
            class="sr-only"
          >
            {{ t('Fermer les détails') }}
          </span>
        </DisclosureButton>
      </div>
    </header>
    <DisclosurePanel
      :id="accordionId"
      class="pt-6"
    >
      <!-- Keys are terms of a list, not headings: they would flood the outline of the page. -->
      <DescriptionList data-testid="extra-list">
        <div
          v-for="(value, key) in extra"
          :key="key"
          class="min-w-0"
        >
          <DescriptionListTerm class="[overflow-wrap:anywhere]">
            {{ key }}
          </DescriptionListTerm>
          <DescriptionListDetails>
            <!-- Plain, selectable text: extras mix identifiers, dates, booleans and JSON, a copy
                 button on each of them would mostly be noise. -->
            <MetadataEmptyValue v-if="value === null || value === undefined || value === ''" />
            <span
              v-else
              class="font-mono text-technical"
            >{{ display(value) }}</span>
          </DescriptionListDetails>
        </div>
      </DescriptionList>
    </DisclosurePanel>
  </Disclosure>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from '@headlessui/vue'
import { RiArrowDownSLine, RiArrowUpSLine } from '@remixicon/vue'
import BrandedButton from './BrandedButton.vue'
import DescriptionList from './DescriptionList.vue'
import DescriptionListDetails from './DescriptionListDetails.vue'
import DescriptionListTerm from './DescriptionListTerm.vue'
import MetadataEmptyValue from './MetadataEmptyValue.vue'
import MetadataTitle from './MetadataTitle.vue'
import { useTranslation } from '../composables/useTranslation'

const accordionId = useId()
const { t } = useTranslation()

defineProps<{
  buttonText: string
  titleText: string
  extra: Record<string, unknown> | null | undefined
  titleLevel: 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'div'
}>()

// Extras come from the API as JSON: anything but a string is shown as its JSON.
function display(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value)
}
</script>
