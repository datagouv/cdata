<template>
  <span class="group/technical flex items-center gap-1 w-fit max-w-full min-w-0 whitespace-nowrap">
    <AppLink
      v-if="href"
      :to="href"
      external
      :rel
      :target="newTab ? '_blank' : undefined"
      class="metadata-link inline-flex items-center min-w-0 max-w-full font-mono text-technical font-normal"
      :title="value"
    >
      <code :class="codeClasses"><span class="block min-w-0 truncate">{{ value }}</span></code>
    </AppLink>
    <!-- Next to a link, the copy button appears with the pointer or the keyboard, like the `reveal`
         variant. Its label is never shown: it names the button for screen readers, the term of the
         list saying what the value is. -->
    <CopyButton
      v-if="href && copyLabel"
      class="opacity-0 transition-[opacity,background-color,color] duration-150 ease-in-out motion-reduce:transition-none group-hover/technical:opacity-100 group-focus-within/technical:opacity-100 data-[copied=true]:opacity-100 [@media(hover:none)]:opacity-100"
      :text="copyText ?? value"
      :label="copyLabel"
      :copied-label="t('Copié !')"
      variant="icon"
      size="sm"
      hide-tooltip
    />
    <CopyButton
      v-else-if="!href && copyLabel"
      :text="copyText ?? value"
      :label="copyLabel"
      :copied-label="t('Copié !')"
      variant="inline"
    >
      <code
        :class="codeClasses"
        :title="value"
      ><span class="block min-w-0 truncate">{{ value }}</span></code>
    </CopyButton>
    <code
      v-else-if="!href"
      class="inline-flex min-w-0 max-w-full p-0 border-0 rounded-none bg-transparent text-gray-title font-mono text-technical font-normal"
      :title="value"
    ><span class="block min-w-0 truncate">{{ value }}</span></code>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useTranslation } from '../composables/useTranslation'
import AppLink from './AppLink.vue'
import CopyButton from './CopyButton.vue'

const props = defineProps<{
  value: string
  copyText?: string
  href?: string | RouteLocationRaw | null
  // `ugc nofollow` for a URL typed by a producer.
  rel?: string
  // A link opens in the current tab on data.gouv.fr; a site built on the library may keep its
  // visitors by opening external links in a new one.
  newTab?: boolean
  // What the value is, to name its copy button: "l'identifiant" gives "Copier l'identifiant".
  // Precise enough to tell apart the same value on several objects of a page (the identifier of
  // which resource). Without a description, no copy button: only for values that are read or
  // followed, not reused elsewhere (see the best practices of /design/metadata).
  description?: string
}>()

const { t } = useTranslation()

const copyLabel = computed(() => props.description ? t('Copier {description}', { description: props.description }) : null)

// Inside a link or a copy button, the value takes their font and colour.
const codeClasses = 'inline-flex min-w-0 max-w-full p-0 border-0 rounded-none bg-transparent text-inherit [font:inherit]'
</script>
