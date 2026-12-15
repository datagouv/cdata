<template>
  <!--
    A source of the AI catalog (/outils-ia), in the frame of the feature cards (FeatureCard): white, gray-default border,
    concentric radii (the card's radius is the inner radius plus the padding and the border between them).
    The card itself is not a link: the title leads to the source, each integration to its tool.
  -->
  <!--
    Two layouts:
    - by default, every card has the same height whatever its text, so that the grid reads as a table of sources:
      the title takes at most two lines, the description exactly DESCRIPTION_LINES lines (cut with an ellipsis
      beyond, the whole text stays in the DOM for assistive technologies), the integrations at least two rows (the most a source has, data.gouv.fr apart), always against the bottom edge,
      at the bottom of the card;
    - `featured`: the source the page is about (data.gouv.fr), the full width of the grid, with its whole text
      and the integrations under it.
  -->
  <article
    class="flex min-w-0 border border-gray-default bg-white text-gray-title
      [--card-padding:calc(var(--spacing)*2)] [--media-radius:var(--radius-sm)]
      p-(--card-padding) rounded-[calc(var(--media-radius)+var(--card-padding)+1px)]"
    :class="featured ? 'flex-col' : 'flex-col h-full'"
  >
    <div
      class="flex flex-col min-w-0 gap-1 p-2 pt-3"
      :class="featured ? 'md:px-4 md:pt-4' : 'flex-1'"
    >
      <component
        :is="titleTag"
        class="m-0 font-semibold text-gray-title [overflow-wrap:anywhere]"
        :class="featured ? 'text-xl/7' : 'text-base/6 line-clamp-2'"
      >
        <!-- Like the titles of the object cards (ObjectCard): black, blue on hover and focus. Only the title is
             a link: it does not cover the card, which stays still. -->
        <a
          v-if="url"
          :href="url"
          class="text-gray-title hover:text-new-primary focus-visible:text-new-primary bg-none no-underline"
        >
          {{ title }}
        </a>
        <template v-else>
          {{ title }}
        </template>
      </component>
      <p
        v-if="description"
        class="m-0 text-sm/[22px] text-gray-secondary"
        :class="featured ? '' : 'flex-1 line-clamp-(--lines) min-h-[calc(var(--lines)*22px)]'"
        :style="featured ? undefined : { '--lines': DESCRIPTION_LINES }"
      >
        {{ description }}
      </p>
    </div>
    <!-- The integrations, as linked badges: the label is the format, the colour and the icon the status, both explained
         by the help of the filters. The status is also in the name of the link, for assistive technologies. -->
    <ul
      class="list-none m-0 flex flex-wrap items-end gap-2 px-2 pt-2 pb-1 min-h-[calc(24px+12px)]"
      :class="featured ? 'md:px-4' : ''"
    >
      <li
        v-for="integration in integrations"
        :key="integration.format"
        class="p-0"
      >
        <Badge
          :to="integration.url"
          :tone="statusDisplay(integration.status)?.tone ?? 'neutral'"
          :icon="statusDisplay(integration.status)?.icon"
          medium
        >
          {{ $t(formatLabels[integration.format]) }}<span class="sr-only">{{ integration.status ? `, ${$t(integration.status)}` : '' }}, {{ title }}</span>
        </Badge>
      </li>
    </ul>
  </article>
</template>

<script setup lang="ts">
import { Badge } from '@datagouv/components-next'
import { formatLabels, statusDisplay, type Format } from '~/utils/ai-catalog'

withDefaults(defineProps<{
  title: string
  description?: string
  // The site of the source, on the title.
  url?: string
  integrations: Array<{ format: Format, url: string, status?: string }>
  titleTag?: 'h2' | 'h3'
  featured?: boolean
}>(), {
  // The page has no section headings: the cards come right after the h1.
  titleTag: 'h2',
})
// The longest description of the catalog (« Sénat & Assemblée Nationale », 234 characters) takes eight lines in a
// card of the three-column grid beside the filters, at 1280px: every card is that tall, a longer text (or the same
// text in a narrower card) is cut.
const DESCRIPTION_LINES = 8
</script>
