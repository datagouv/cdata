<template>
  <!-- Laid out by the width of the viewer, not the screen's: on a tablet the resource
       list takes the left of the explorer and leaves the viewer under 400 px.
       Under 672 px: the name, then the metadata on as many lines as needed.
       Under 448 px: the buttons get a line of their own, under them. -->
  <div
    ref="root"
    class="@container shrink-0"
  >
    <header class="flex min-h-14 flex-col gap-2 border-b border-gray-default bg-gray-some px-3 py-2 @md:flex-row @md:items-center @md:justify-between @2xl:h-14 @2xl:py-0">
      <div class="flex min-w-0 flex-col gap-0.5 overflow-hidden text-[13px] text-gray-medium @2xl:flex-row @2xl:items-center @2xl:gap-1.5">
        <!-- On mobile the resource list is hidden: the whole name opens it instead. -->
        <ResourceSelector
          v-if="hasSelector"
          :dataset
          :resources="resources!"
          :selected-id="resource.id"
          :resource-to="resourceTo!"
          :replace
          class="min-w-0 md:hidden"
        >
          <ResourceIconBadge :resource />
          <!-- The whole name, on several lines if need be: file names have no spaces to wrap at. -->
          <span class="min-w-0 break-all font-medium text-gray-title">{{ resourceTitle }}</span>
        </ResourceSelector>
        <div
          class="min-w-0 items-center gap-1.5"
          :class="hasSelector ? 'hidden md:flex' : 'flex'"
        >
          <ResourceIconBadge :resource />
          <span
            class="min-w-0 break-all font-medium text-gray-title @2xl:truncate"
            :title="resourceTitle"
          >{{ resourceTitle }}</span>
        </div>
        <!-- Desktop: one line where the metadata gives way long before the title does
           (hence the shrink factor), so the resource name stays readable — and the
           title truncates rather than being clipped by the row, which would push the
           copy button out of view. Inline flow (not flex) so text-overflow renders the
           ellipsis; spacing is carried by the separators' margins.
           Mobile: the metadata wraps onto as many lines as it needs, without
           separators. -->
        <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 @2xl:block @2xl:truncate @2xl:[flex-shrink:9999]">
          <span class="mr-1.5 hidden @2xl:inline">·</span>
          <span>
            <TranslationT keypath="mis à jour {date}">
              <template #date>
                <FormattedDate
                  :date="resource.last_modified"
                  format="relative"
                />
              </template>
            </TranslationT>
          </span>
          <template v-if="resourceFilesize">
            <span class="mx-1.5 hidden @2xl:inline">·</span>
            <span>{{ filesize(resourceFilesize) }}</span>
          </template>
          <template v-if="resource.format">
            <span class="mx-1.5 hidden @2xl:inline">·</span>
            <span class="rounded bg-gray-lower px-1.5 py-0.5 text-[12px] uppercase leading-4 text-gray-medium">{{ resource.format }}</span>
          </template>
          <template v-if="resource.schema?.name || resource.schema?.url">
            <span class="mx-1.5 hidden @2xl:inline">·</span>
            <SchemaBadge :resource />
          </template>
          <span class="mx-1.5 hidden @2xl:inline">·</span>
          <span class="inline-flex items-center gap-0.5 align-middle">
            <RiDownloadLine class="size-3" />
            {{ summarize(resource.metrics.views) }}
          </span>
        </div>
        <CopyButton
          :label="t('Copier le lien')"
          :copied-label="t('Lien copié !')"
          :text="externalUrl"
          variant="icon"
          class="hidden shrink-0 @2xl:inline-flex"
        />
      </div>
      <div
        v-if="!fullscreen"
        class="flex shrink-0 items-center gap-2"
      >
        <ResourceMainAction
          :resource="resource"
          :dataset="dataset"
          :compact
        />
        <BrandedButton
          v-if="exploreTo"
          :href="exploreTo(resource)"
          :icon="RiFullscreenLine"
          icon-only
          color="secondary"
          size="xs"
          :title="t('Explorer les données')"
          @click="trackEvent('Jeux de données', 'Explorer les données', 'Bouton : explorer les données')"
        >
          {{ t('Explorer les données') }}
        </BrandedButton>
      </div>
    </header>
  </div>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementSize } from '@vueuse/core'
import { RiDownloadLine, RiFullscreenLine } from '@remixicon/vue'
import BrandedButton from '../BrandedButton.vue'
import CopyButton from '../CopyButton.vue'
import ResourceIconBadge from '../ResourceIconBadge.vue'
import SchemaBadge from '../ResourceAccordion/SchemaBadge.vue'
import ResourceSelector from './ResourceSelector.vue'
import ResourceMainAction from './ResourceMainAction.vue'
import FormattedDate from '../FormattedDate.vue'
import TranslationT from '../TranslationT.vue'
import { filesize, summarize } from '../../functions/helpers'
import { getResourceFilesize, resolveResourceExternalUrl } from '../../functions/resources'
import { trackEvent } from '../../functions/matomo'
import { useTranslation } from '../../composables/useTranslation'
import type { RouteLocationRaw } from 'vue-router'
import type { Resource } from '../../types/resources'
import type { Dataset, DatasetV2 } from '../../types/datasets'

// Shared by the viewer and its loading skeleton: everything here comes from the
// resource itself, so the skeleton renders the real header instead of pulsing
// placeholders over data it already holds.
const props = defineProps<{
  dataset: Dataset | DatasetV2
  resource: Resource
  resources?: Resource[]
  resourceTo?: (resource: Resource) => RouteLocationRaw
  exploreTo?: (resource: Resource) => string | RouteLocationRaw
  // Overrides the "Copier le lien" target.
  resourceExternalUrl?: (resource: Resource) => string
  replace?: boolean
  // Fullscreen mode hides the inline actions — they live in the dataset context bar above.
  fullscreen?: boolean
}>()

const { t } = useTranslation()

// Between 448 and 672 px of viewer, the buttons share the name's line: the download
// button keeps only its icon. Narrower, they have a line of their own and room for the
// label. Measured, since a button's label can't follow a container query.
const { width } = useElementSize(useTemplateRef<HTMLElement>('root'))
const compact = computed(() => width.value >= 448 && width.value < 672)

const resourceTitle = computed(() => props.resource.title || t('Fichier sans nom'))
const hasSelector = computed(() => !!(props.resources && props.resources.length > 1 && props.resourceTo))
const resourceFilesize = computed(() => getResourceFilesize(props.resource))
const externalUrl = computed(() => resolveResourceExternalUrl(props.dataset, props.resource, props.resourceExternalUrl))
</script>
