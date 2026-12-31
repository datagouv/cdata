<template>
  <div
    class="flex flex-col items-center justify-center gap-2 text-center"
    :class="isCard ? 'size-full p-4' : 'px-4 py-8'"
  >
    <!-- Mounted empty and filled once per load: screen readers skip a live region inserted with its text. -->
    <p
      v-if="!isCard"
      role="status"
      class="sr-only"
    >
      {{ announcement }}
    </p>
    <p
      v-if="isCard && (status === 'error' || !complete)"
      class="m-0 text-sm text-gray-medium"
    >
      {{ t('Valeur indisponible') }}
    </p>
    <p
      v-else-if="!complete"
      class="m-0 text-gray-medium"
    >
      {{ incompleteMessage }}
    </p>
    <template v-else-if="status === 'error'">
      <p class="m-0 text-gray-medium">
        {{ loadErrorMessage }}
      </p>
      <BrandedButton
        v-if="canRetry"
        color="tertiary"
        size="xs"
        :icon="RiRefreshLine"
        @click="load"
      >
        {{ t('Réessayer') }}
      </BrandedButton>
    </template>
    <p
      v-else-if="!hasRendered"
      class="m-0 text-gray-medium"
    >
      {{ t('Chargement…') }}
    </p>
    <div
      v-else
      class="flex min-w-0 max-w-full flex-col items-center gap-2 transition-opacity motion-reduce:transition-none"
      :class="veiled ? 'opacity-50' : ''"
      :aria-busy="veiled || undefined"
    >
      <p
        v-if="valueParts"
        data-testid="indicator-value"
        class="m-0 max-w-full break-words font-bold leading-none tabular-nums text-new-gray-dark"
        :class="isCard ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'"
      >
        <template
          v-for="(part, index) in valueParts"
          :key="index"
        >
          <!-- The only line break point, between the number and its unit; break-words stays the last resort. -->
          <template v-if="index > 0">
            {{ UNIT_SEPARATOR }}<wbr>
          </template>
          <span class="inline-block max-w-full">{{ part }}</span>
        </template>
      </p>
      <p
        v-else
        class="m-0 text-gray-medium"
      >
        {{ noValueMessage }}
      </p>
    </div>
    <component
      :is="titleTag"
      v-if="!isCard"
      class="m-0 text-base font-normal text-new-gray-medium"
    >
      {{ indicator.title }}
    </component>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RiRefreshLine } from '@remixicon/vue'
import { watchDebounced } from '@vueuse/shared'
import BrandedButton from '../BrandedButton.vue'
import { useReloadVeil, type LoadStatus } from '../../composables/useReloadVeil'
import { useTranslation } from '../../composables/useTranslation'
import { useComponentsConfig } from '../../config'
import { fetchIndicatorValue, indicatorDataKey, indicatorValueParts, isIndicatorComplete } from '../../functions/indicators'
import { UNIT_SEPARATOR } from '../../functions/visualizations'
import { canRetryTabularError, tabularErrorMessage } from '../../functions/tabularApi'
import type { TitleTag } from '../../types/ui'
import type { Indicator, IndicatorForApi } from '../../types/visualizations'

const props = withDefaults(defineProps<{
  indicator: Indicator | IndicatorForApi
  size?: 'default' | 'card'
  titleTag?: TitleTag
}>(), { size: 'default', titleTag: 'p' })

const { t, locale } = useTranslation()
const config = useComponentsConfig()

const isCard = computed(() => props.size === 'card')
const complete = computed(() => isIndicatorComplete(props.indicator.content))

const status = ref<LoadStatus>('idle')
const error = ref<unknown>(null)
const value = ref<number | null>(null)
const { hasRendered, veiled } = useReloadVeil(status)

const incompleteMessage = computed(() => t('Choisissez une colonne pour afficher l’indicateur.'))
const noValueMessage = computed(() => t('Aucune valeur à afficher.'))
const loadErrorMessage = computed(() => tabularErrorMessage(error.value, t) ?? t('Une erreur est survenue lors du chargement de l’indicateur.'))
const canRetry = computed(() => canRetryTabularError(error.value))
const valueParts = computed(() => value.value === null
  ? null
  : indicatorValueParts(value.value, locale, props.indicator.content.unit, props.indicator.content.unit_position))
// Written by `load` only, so a unit typed after the load does not announce the value again.
const announcement = ref('')

let latestRequest = 0

async function load() {
  const request = ++latestRequest
  if (!complete.value) {
    status.value = 'idle'
    // At mount the message is already on screen and nothing changed, so there is nothing to announce.
    if (request > 1) announcement.value = incompleteMessage.value
    return
  }
  status.value = 'pending'
  error.value = null
  announcement.value = ''
  try {
    const result = await fetchIndicatorValue(config, props.indicator.content)
    if (request !== latestRequest) return
    value.value = result
    status.value = 'success'
    announcement.value = valueParts.value?.join(UNIT_SEPARATOR) ?? noValueMessage.value
  }
  catch (err) {
    if (request !== latestRequest) return
    error.value = err
    status.value = 'error'
    announcement.value = loadErrorMessage.value
  }
}

// An indicator has no image: the contract of `VisualizationViewer.capture()`.
function capture(): null {
  return null
}

defineExpose({ capture })

// On mount only: a server render would send the request and throw its answer away.
onMounted(load)
watchDebounced(() => indicatorDataKey(props.indicator.content), load, { debounce: config.searchDebounce ?? 300 })
</script>
