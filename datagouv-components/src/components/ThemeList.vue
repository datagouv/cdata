<template>
  <div class="flex flex-wrap gap-2 items-start">
    <!-- A theme is a concept, not a route (search by theme is not implemented
         yet): a plain chip, unlike the clickable tags — when search lands, a
         link variant would follow Tag's `to`. The scheme stays a muted inline
         prefix telling the vocabulary the label comes from; it stays in the
         accessible name too, so a chip reads as it looks ("scheme : label").
         Following the "Avec infobulle" tag, the chip is the popover button of a
         Toggletip: the info icon shows the URI is not the whole story, clicking
         toggles the infobulle; the structural URI never becomes the chip text.
         :styled-button="false" and button-class="" go together: alone, the
         first would keep the circular w-8 h-8 sizing. -->
    <template
      v-for="(theme, index) in themes"
      :key="themeKey(theme, index)"
    >
      <Toggletip
        v-if="hiddenUri(theme)"
        class="flex"
        :styled-button="false"
        button-class=""
        :button-props="{
          'as': Tag,
          'wrap': true,
          'icon': RiInformationLine,
          // Naming the disclosure, like the other Toggletips of the library:
          // the info icon is aria-hidden, so the title is the affordance.
          'title': t('Afficher l\'URI de la thématique'),
          'data-testid': 'theme-chip',
        }"
      >
        <span
          v-if="schemeLabel(theme)"
          class="text-gray-secondary"
        >{{ schemeLabel(theme) }}&nbsp;:&nbsp;</span>
        <span>{{ labelOf(theme) }}</span>
        <template #toggletip>
          <section class="flex flex-col gap-3 text-sm/[22px] text-gray-title">
            <p class="m-0 font-semibold">
              {{ t('URI') }}
            </p>
            <p class="m-0 [overflow-wrap:anywhere]">
              {{ theme.uri }}
            </p>
          </section>
        </template>
      </Toggletip>
      <!-- No label: the URI is already the chip text, an infobulle would only
           repeat it, and nothing is hidden from the keyboard. -->
      <Tag
        v-else
        wrap
      >
        <span
          v-if="schemeLabel(theme)"
          class="text-gray-secondary"
        >{{ schemeLabel(theme) }}&nbsp;:&nbsp;</span>
        <span>{{ labelOf(theme) }}</span>
      </Tag>
    </template>
  </div>
</template>

<script setup lang="ts">
import { RiInformationLine } from '@remixicon/vue'
import Tag from './Tag.vue'
import Toggletip from './Toggletip.vue'
import { useTranslation } from '../composables/useTranslation'
import type { Theme } from '../types/themes'

const { t } = useTranslation()

// Known concepts (INSPIRE, EU HVD categories) are enriched with a label and a
// scheme by the backend; custom ones may carry only a URI, or a whitespace
// label that reads as none. Wrapping keeps the long labels readable, and the
// label being there already, the text is never cut: the URI alone moves to the
// infobulle.
function schemeLabel(theme: Theme): string | undefined {
  return theme.scheme?.label?.trim() || undefined
}

function labelOf(theme: Theme): string {
  // An empty or whitespace-only label is treated as missing, and a real label
  // is trimmed: `??` alone would not catch an empty string.
  return theme.label?.trim() || theme.uri
}

// A stable identity for the chip: two entries with the same URI and label — a
// repeated theme, or the same concept under another scheme — must stay two
// distinct chips, so the scheme ends the ambiguity and the index ties true
// duplicates.
function themeKey(theme: Theme, index: number): string {
  return `${theme.uri}:${theme.scheme?.uri ?? ''}:${theme.label?.trim() ?? ''}:${index}`
}

// Same guard as labelOf: no real label, the URI is the chip text, so there is
// no hidden information worth toggling the infobulle for.
function hiddenUri(theme: Theme): boolean {
  return !!theme.label?.trim()
}

defineProps<{
  themes: Array<Theme>
}>()
</script>
