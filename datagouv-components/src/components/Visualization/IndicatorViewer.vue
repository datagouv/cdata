<template>
  <div
    class="flex flex-col items-center justify-center gap-2 text-center"
    :class="isCard ? 'size-full p-4' : 'px-4 py-8'"
  >
    <p
      v-if="isCard && (status === 'error' || !complete)"
      class="m-0 text-sm text-gray-medium"
    >
      {{ t('Valeur indisponible') }}
    </p>
    <p
      v-else-if="!complete"
      role="status"
      class="m-0 text-gray-medium"
    >
      {{ t('Choisissez une colonne pour afficher le chiffre clé.') }}
    </p>
    <template v-else-if="status === 'error'">
      <p
        role="alert"
        class="m-0 text-gray-medium"
      >
        {{ errorMessage ?? t('Une erreur est survenue lors du chargement du chiffre clé.') }}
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
      v-else-if="!loaded"
      role="status"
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
        {{ t('Aucune valeur à afficher.') }}
      </p>
      <p
        v-if="!isCard"
        class="m-0 text-new-gray-medium"
      >
        {{ indicator.title }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RiRefreshLine } from '@remixicon/vue'
import { watchDebounced } from '@vueuse/shared'
import BrandedButton from '../BrandedButton.vue'
import { useReloadVeil } from '../../composables/useReloadVeil'
import { useTranslation } from '../../composables/useTranslation'
import { useComponentsConfig } from '../../config'
import { fetchIndicatorValue, indicatorDataKey, indicatorValueParts, isIndicatorComplete } from '../../functions/indicators'
import { canRetryTabularError, tabularErrorMessage } from '../../functions/tabularApi'
import type { Indicator, IndicatorForApi } from '../../types/visualizations'

const props = withDefaults(defineProps<{
  indicator: Indicator | IndicatorForApi
  size?: 'default' | 'card'
}>(), { size: 'default' })

const UNIT_SEPARATOR = '\u00A0'

const { t, locale } = useTranslation()
const config = useComponentsConfig()

const isCard = computed(() => props.size === 'card')
const complete = computed(() => isIndicatorComplete(props.indicator))

const status = ref<'idle' | 'pending' | 'success' | 'error'>('idle')
const error = ref<unknown>(null)
const value = ref<number | null>(null)
const loaded = ref(false)
const { veiled } = useReloadVeil(status)

const errorMessage = computed(() => tabularErrorMessage(error.value, t))
const canRetry = computed(() => canRetryTabularError(error.value))
const valueParts = computed(() => value.value === null
  ? null
  : indicatorValueParts(value.value, locale, props.indicator.unit, props.indicator.unit_position))

let latestRequest = 0

async function load() {
  const request = ++latestRequest
  if (!complete.value) {
    status.value = 'idle'
    loaded.value = false
    return
  }
  status.value = 'pending'
  error.value = null
  try {
    const result = await fetchIndicatorValue(config, props.indicator)
    if (request !== latestRequest) return
    value.value = result
    loaded.value = true
    status.value = 'success'
  }
  catch (err) {
    if (request !== latestRequest) return
    error.value = err
    loaded.value = false
    status.value = 'error'
  }
}

// A key figure has no image: the contract of `VisualizationViewer.capture()`.
function capture(): null {
  return null
}

defineExpose({ capture })

// On mount only: a server render would send the request and throw its answer away.
onMounted(load)
watchDebounced(() => indicatorDataKey(props.indicator), load, { debounce: config.searchDebounce ?? 300 })
</script>
