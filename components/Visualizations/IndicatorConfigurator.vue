<template>
  <div>
    <div class="rounded-md border border-new-gray-light bg-white lg:flex lg:h-[calc(100dvh-3rem)] lg:min-h-[640px] lg:max-h-[860px] lg:flex-col lg:overflow-hidden">
      <VisualizationSourceBand
        v-model:producer="producer"
        v-model:dataset="dataset"
        v-model:resource-id="form.resource_id"
        :column-count="columnCount"
        @retry="loadColumns(form.resource_id)"
      />

      <div class="grid lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]">
        <section
          class="min-w-0 lg:col-span-7 lg:flex lg:min-h-0 lg:flex-col"
          :aria-labelledby="previewHeadingId"
        >
          <div class="shrink-0 bg-gray-some py-2 px-6 shadow-[inset_0_-1px_0_var(--color-gray-default)]">
            <h2
              :id="previewHeadingId"
              class="mb-0 text-xs font-bold"
            >
              {{ $t('Visualisation') }}
            </h2>
            <p class="mb-0 mt-0.5 text-[11px] leading-4 text-new-gray-medium">
              {{ $t('Prévisualisation et données source') }}
            </p>
          </div>
          <div class="space-y-4 py-4 px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div
              v-if="form.resource_id"
              class="overflow-hidden rounded-md border border-gray-default divide-y divide-gray-default"
              data-testid="indicator-preview-block"
            >
              <ClientOnly>
                <IndicatorViewer :indicator="indicatorForViewer" />
              </ClientOnly>
              <p
                v-if="form.description"
                class="mb-0 p-4 text-new-gray-medium"
              >
                {{ form.description }}
              </p>
              <div
                v-if="sourceText"
                class="px-4 py-2 text-sm text-new-gray-medium"
              >
                {{ $t('Source') }}: {{ sourceText }}
              </div>
            </div>
            <BlankState
              v-else
              :icon="RiNumbersLine"
              :title="$t('Aucune source sélectionnée')"
              :description="$t('Choisissez un jeu de données et une ressource dans le bandeau source pour commencer.')"
            />
          </div>
        </section>

        <section
          class="min-w-0 border-t border-new-gray-medium-clic lg:col-span-5 lg:flex lg:min-h-0 lg:flex-col lg:border-l lg:border-t-0"
          :aria-labelledby="editorHeadingId"
        >
          <div class="shrink-0 bg-gray-some py-2 px-6 shadow-[inset_0_-1px_0_var(--color-gray-default)]">
            <h2
              :id="editorHeadingId"
              class="mb-0 text-xs font-bold"
            >
              {{ initialIndicator ? $t('Modifier la visualisation') : $t('Créer une visualisation') }}
            </h2>
          </div>
          <form
            :id="formId"
            class="space-y-6 py-6 px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
            @submit.prevent="saveIndicator"
          >
            <template v-if="form.resource_id">
              <RequiredExplanation />
              <VisualizationFilters
                v-model="form.filters"
                :columns="resourceColumns"
              />

              <div class="min-w-0 border-t border-new-gray-light py-4">
                <fieldset class="m-0 min-w-0 space-y-4">
                  <legend class="mb-2 text-xs font-bold">
                    {{ $t('Contenu') }}
                  </legend>
                  <div
                    class="fr-input-group"
                    :class="{ 'fr-input-group--error': getFirstError('title') }"
                  >
                    <label
                      :for="titleId"
                      class="font-bold fr-label"
                    >{{ $t('Titre') }} <Required :required="true" /></label>
                    <!-- aria-required, not required: the native bubble would replace the inline errors of useForm. -->
                    <input
                      :id="titleId"
                      ref="titleInput"
                      v-model="form.title"
                      type="text"
                      class="w-full fr-input"
                      :class="{ 'fr-input--error': getFirstError('title') }"
                      aria-required="true"
                      :aria-invalid="getFirstError('title') ? 'true' : undefined"
                      :aria-describedby="getFirstError('title') ? titleErrorId : undefined"
                      @blur="touch('title')"
                    >
                    <p
                      v-if="getFirstError('title')"
                      :id="titleErrorId"
                      class="fr-error-text"
                    >
                      {{ getFirstError('title') }}
                    </p>
                  </div>

                  <div
                    class="fr-input-group"
                    :class="{ 'fr-input-group--error': getFirstError('description') }"
                  >
                    <label
                      :for="descriptionId"
                      class="font-bold fr-label"
                    >{{ $t('Description') }} <Required :required="true" /></label>
                    <textarea
                      :id="descriptionId"
                      ref="descriptionInput"
                      v-model="form.description"
                      class="w-full fr-input"
                      :class="{ 'fr-input--error': getFirstError('description') }"
                      rows="2"
                      aria-required="true"
                      :aria-invalid="getFirstError('description') ? 'true' : undefined"
                      :aria-describedby="getFirstError('description') ? descriptionErrorId : undefined"
                      @blur="touch('description')"
                    />
                    <p
                      v-if="getFirstError('description')"
                      :id="descriptionErrorId"
                      class="fr-error-text"
                    >
                      {{ getFirstError('description') }}
                    </p>
                  </div>
                </fieldset>
              </div>

              <div class="min-w-0 border-t border-new-gray-light py-4">
                <fieldset class="m-0 min-w-0 space-y-4">
                  <legend class="mb-2 text-xs font-bold">
                    {{ $t('Chiffre clé') }}
                  </legend>
                  <div>
                    <label
                      :for="aggregateId"
                      class="fr-label"
                    >{{ $t('Calcul') }}</label>
                    <select
                      :id="aggregateId"
                      v-model="form.aggregate"
                      class="w-full fr-select"
                    >
                      <option
                        v-for="option in aggregateOptions(t, resourceColumns)"
                        :key="option.value"
                        :value="option.value"
                        :disabled="option.disabled"
                      >
                        {{ option.label }}
                      </option>
                    </select>
                  </div>

                  <div ref="columnField">
                    <SearchableSelect
                      :model-value="indicatorColumnValue(form.column, resourceColumns)"
                      :label="$t('Colonne')"
                      :placeholder="$t('Rechercher une colonne...')"
                      :hint-text="needsColumn ? undefined : $t('Facultatif : sans colonne, toutes les lignes sont comptées.')"
                      :error-text="getFirstError('column')"
                      :required="needsColumn"
                      :options="indicatorColumnOptions(form.aggregate, resourceColumns)"
                      :display-value="(option: ColumnDefinition) => option.name"
                      :get-option-id="(option: ColumnDefinition) => option.name"
                      :group-by="(option: ColumnDefinition) => typeConfig[option.type]?.label || option.type"
                      :multiple="false"
                      class="w-full"
                      @update:model-value="(column) => form.column = column?.name ?? null"
                    >
                      <template #option="{ option }">
                        <component
                          :is="typeConfig[option.type]?.icon ?? RiText"
                          class="inline w-4 h-4 mr-2"
                        />
                        {{ option.name }}
                      </template>
                    </SearchableSelect>
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        :for="unitId"
                        class="fr-label"
                      >{{ $t('Unité') }}</label>
                      <input
                        :id="unitId"
                        v-model="form.unit"
                        type="text"
                        class="w-full fr-input"
                        :placeholder="$t('ex: €, %, kg')"
                      >
                    </div>
                    <div>
                      <label
                        :for="unitPositionId"
                        class="fr-label"
                      >{{ $t('Position') }}</label>
                      <select
                        :id="unitPositionId"
                        v-model="form.unit_position"
                        class="w-full fr-select"
                      >
                        <option value="suffix">
                          {{ $t('Suffixe') }}
                        </option>
                        <option value="prefix">
                          {{ $t('Préfixe') }}
                        </option>
                      </select>
                    </div>
                  </div>
                </fieldset>
              </div>
            </template>
            <div
              v-else
              class="grid min-h-[420px] place-items-center text-center"
              data-testid="indicator-form-empty"
            >
              <div class="max-w-xs">
                <span class="mx-auto grid size-12 place-items-center rounded-full bg-gray-lower text-new-gray-medium-clic">
                  <RiSettings3Line
                    class="size-5"
                    aria-hidden="true"
                  />
                </span>
                <p class="mb-0 mt-4 text-sm font-semibold text-new-gray-dark">
                  {{ $t('Aucun chiffre clé à configurer') }}
                </p>
                <p class="mb-0 mt-1 text-xs leading-5 text-new-gray-medium">
                  {{ $t('Sélectionnez d’abord un jeu de données et une ressource.') }}
                </p>
              </div>
            </div>
          </form>

          <div
            v-if="form.resource_id && isAdmin"
            class="shrink-0 border-t border-gray-default bg-white py-3 px-6"
            data-testid="indicator-save-footer"
          >
            <BrandedButton
              type="submit"
              :form="formId"
              :loading="saving"
            >
              {{ $t('Sauvegarder le chiffre clé') }}
            </BrandedButton>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ColumnDefinition, Indicator, IndicatorForm, Owned } from '@datagouv/components-next'
import { BlankState, BrandedButton, IndicatorViewer, aggregateNeedsColumn, SearchableSelect, buildColumnsFromProfile, buildTypeConfig, toIndicatorApi, toast, useGetProfile, useTranslation } from '@datagouv/components-next'
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import { RiNumbersLine, RiSettings3Line, RiText } from '@remixicon/vue'
import VisualizationFilters from './VisualizationFilters.vue'
import type { DatasetSuggest } from '~/types/types'
import { isMeAdmin } from '~/utils/auth'
import { aggregateOptions } from '~/utils/charts'
import { indicatorColumnOptions, indicatorColumnValue, keepIndicatorColumn } from '~/utils/indicators'
import VisualizationSourceBand from './VisualizationSourceBand.vue'

const form = defineModel<IndicatorForm>({ required: true })

const props = defineProps<{
  initialIndicator?: Indicator
}>()

const emit = defineEmits<{ saved: [indicator: Indicator] }>()

const { $api } = useNuxtApp()
const { t } = useTranslation()
const getProfile = useGetProfile()
const isAdmin = isMeAdmin()
const typeConfig = buildTypeConfig(t)

const previewHeadingId = useId()
const editorHeadingId = useId()
const formId = useId()
const titleId = useId()
const titleErrorId = useId()
const descriptionId = useId()
const descriptionErrorId = useId()
const aggregateId = useId()
const unitId = useId()
const unitPositionId = useId()

const producer = ref<Owned | null>(null)
const dataset = ref<DatasetSuggest | null>(null)
// A failed profile means unknown columns, not a resource without columns.
const columnsState = ref<{ status: 'pending' | 'failed' | 'ok', columns: Array<ColumnDefinition> } | null>(null)
const resourceColumns = computed(() => columnsState.value?.status === 'ok' ? columnsState.value.columns : [])
const columnCount = computed(() => {
  if (columnsState.value?.status === 'ok') return columnsState.value.columns.length
  return columnsState.value?.status === 'failed' ? 'failed' : null
})
const needsColumn = computed(() => aggregateNeedsColumn(form.value.aggregate))
const savedIndicator = ref<Indicator | null>(props.initialIndicator ?? null)
const saving = ref(false)

const indicatorForViewer = computed(() => toIndicatorApi(form.value))

const sourceText = computed(() => {
  if (!dataset.value) return ''
  const orgName = producer.value?.organization?.name || ''
  return `${dataset.value.title}${orgName ? ` - ${orgName}` : ''} - datagouv.fr`
})

const { touch, isTouched, getFirstError, validate } = useForm(form, {
  title: [required()],
  description: [required()],
  column: [ruleIf(needsColumn, required(t('Choisissez une colonne pour ce calcul.')))],
})
const titleInput = useTemplateRef('titleInput')
const descriptionInput = useTemplateRef('descriptionInput')
const columnField = useTemplateRef('columnField')

watch(() => form.value.title, () => {
  if (isTouched('title')) touch('title')
})
watch(() => form.value.description, () => {
  if (isTouched('description')) touch('description')
})
watch([() => form.value.column, needsColumn], () => {
  if (isTouched('column')) touch('column')
})

watch(producer, (newProducer) => {
  if (newProducer?.organization?.id) {
    form.value.owned = { organization: newProducer.organization.id, owner: null }
  }
  else if (newProducer?.owner?.id) {
    form.value.owned = { organization: null, owner: newProducer.owner.id }
  }
})

async function loadColumns(resourceId: string) {
  columnsState.value = { status: 'pending', columns: [] }
  try {
    const profile = await getProfile(resourceId)
    if (form.value.resource_id !== resourceId) return
    columnsState.value = { status: 'ok', columns: buildColumnsFromProfile(profile) }
    form.value.column = keepIndicatorColumn(form.value.column, form.value.aggregate, columnsState.value.columns)
  }
  catch (error) {
    if (form.value.resource_id !== resourceId) return
    console.error(`Failed to load columns for resource ${resourceId}:`, error)
    // Unknown columns keep the column as it is: saving the key figure must not lose it.
    columnsState.value = { status: 'failed', columns: [] }
  }
}

watch(() => form.value.resource_id, (resourceId) => {
  if (resourceId) loadColumns(resourceId)
  else columnsState.value = null
}, { immediate: true })

watch(() => form.value.aggregate, (aggregate) => {
  if (columnsState.value?.status === 'ok') {
    form.value.column = keepIndicatorColumn(form.value.column, aggregate, columnsState.value.columns)
  }
})

function focusFirstInvalidField() {
  if (getFirstError('title')) titleInput.value?.focus()
  else if (getFirstError('description')) descriptionInput.value?.focus()
  else if (getFirstError('column')) {
    columnField.value?.querySelector('input')?.focus()
    // Focus brings the input above the footer, not its error below it.
    columnField.value?.scrollIntoView({ block: 'nearest' })
  }
}

async function saveIndicator() {
  // Set before the first await, or a second click while validating would create a second key figure.
  if (saving.value) return
  saving.value = true
  try {
    if (!await validate()) {
      focusFirstInvalidField()
      return
    }
    const indicatorForApi = toIndicatorApi(form.value)
    const update = savedIndicator.value?.id
    try {
      savedIndicator.value = update
        ? await $api<Indicator>(`/api/1/visualizations/${update}/`, { method: 'PATCH', body: JSON.stringify(indicatorForApi) })
        : await $api<Indicator>('/api/1/visualizations/', { method: 'POST', body: JSON.stringify(indicatorForApi) })
    }
    catch {
      // $api already shows the error in a toast.
      return
    }
    emit('saved', savedIndicator.value)
    toast.success(update ? t('Chiffre clé mis à jour !') : t('Chiffre clé sauvegardé !'))
  }
  finally {
    saving.value = false
  }
}

if (props.initialIndicator) {
  producer.value = props.initialIndicator.organization
    ? { organization: props.initialIndicator.organization, owner: null }
    : { organization: null, owner: props.initialIndicator.owner }
}
</script>
