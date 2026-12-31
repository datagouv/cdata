<template>
  <div class="min-w-0 border-t border-new-gray-light py-4">
    <fieldset class="m-0 min-w-0 space-y-4">
      <legend class="mb-2 text-xs font-bold">
        {{ $t('Axe X') }}
      </legend>
      <div>
        <SearchableSelect
          v-model="xAxisColumnProxy"
          :label="$t('Choisir quoi afficher')"
          :placeholder="$t('Rechercher une colonne à afficher...')"
          :options="xAxisColumnOptions"
          :display-value="(opt: ColumnDefinition) => opt.name"
          :get-option-id="(opt: ColumnDefinition) => opt.name"
          :group-by="(opt: ColumnDefinition) => columnTypeLabel(typeConfig, opt.type)"
          :multiple="false"
          class="w-full"
        >
          <template #option="{ option }">
            <component
              :is="columnTypeIcon(typeConfig, option.type)"
              class="inline w-4 h-4 mr-2"
            />
            {{ option.name }}
          </template>
        </SearchableSelect>
      </div>
      <div>
        <label
          :for="xAxisTypeId"
          class="fr-label"
        >{{ $t('Type') }}</label>
        <select
          :id="xAxisTypeId"
          v-model="form.x_axis.type"
          class="w-full fr-select"
          :aria-describedby="circular ? xAxisTypeNoteId : undefined"
        >
          <option value="discrete">
            {{ $t('Discret (catégories)') }}
          </option>
          <option
            value="continuous"
            :disabled="circular"
          >
            {{ $t('Continu (valeurs)') }}
          </option>
        </select>
        <p
          v-if="circular"
          :id="xAxisTypeNoteId"
          class="m-0 mt-1 text-xs text-new-gray-medium"
        >
          {{ $t('L’axe X d’un camembert ou d’un donut est discret : une part par valeur.') }}
        </p>
      </div>
      <div class="min-w-0">
        <Listbox
          v-model="sortProxy"
          :label="$t('Trier par')"
          class="w-full"
          data-testid="x-axis-sort"
          :options="sortOptions"
          :display-value="(opt) => formatColumnLabel(opt) || $t('Sélectionnez une option')"
          :get-option-id="(opt) => opt.value"
        >
          <template #button>
            <div class="w-full flex items-center justify-between gap-2 min-w-0">
              <div
                class="truncate"
                :class="{ 'text-new-disabled-text': !sortProxy }"
              >
                {{ formatColumnLabel(sortProxy) || $t('Sélectionnez une option') }}
              </div>
              <RiArrowDownSLine class="flex-none size-4 justify-self-end" />
            </div>
          </template>
          <template #option="{ option }">
            <div class="w-full flex items-center justify-between gap-2">
              <span class="truncate">{{ formatColumnLabel(option) }}</span>
              <component
                :is="option.icon"
                v-if="option.icon"
                class="size-4 text-new-gray-medium"
              />
            </div>
          </template>
        </Listbox>
      </div>
      <div>
        <label
          :for="limitId"
          class="fr-label"
        >
          {{ $t('Nombre de valeurs') }}
          <span class="fr-hint-text">{{ $t('{n} valeurs maximum', { n: CHART_MAX_LIMIT }) }}</span>
        </label>
        <input
          :id="limitId"
          :value="form.x_axis.limit ?? ''"
          type="number"
          :min="1"
          :max="CHART_MAX_LIMIT"
          step="1"
          class="w-full fr-input"
          @input="onLimitInput"
        >
      </div>
    </fieldset>
  </div>

  <div class="min-w-0 border-t border-new-gray-light py-4">
    <fieldset
      ref="seriesFieldset"
      class="m-0 min-w-0 space-y-4"
      data-testid="chart-series"
    >
      <legend class="mb-2 text-xs font-bold">
        {{ $t('Séries') }}
      </legend>
      <component
        :is="severalSeries ? 'fieldset' : 'div'"
        v-for="(serie, index) in form.series"
        :key="index"
        :class="severalSeries ? 'm-0 min-w-0 space-y-4 rounded border border-new-gray-light p-3' : 'space-y-4'"
        :data-testid="`series-${index}`"
      >
        <legend
          v-if="severalSeries"
          class="px-1 text-xs font-bold"
        >
          {{ $t('Série {n}', { n: index + 1 }) }}
        </legend>
        <div>
          <label
            :for="`${calculationId}-${index}`"
            class="fr-label"
          >{{ $t('Calcul') }}</label>
          <select
            :id="`${calculationId}-${index}`"
            :value="getSerieCalculation(serie)"
            class="w-full fr-select"
            :aria-describedby="circular ? `${calculationNoteId}-${index}` : undefined"
            @change="(event) => applySerieCalculation(serie, (event.target as HTMLSelectElement).value as SerieCalculation, form.x_axis.column_x, columnsOf(serie.resource_id), columnsTakenByOthers(form.series, serie))"
          >
            <option
              v-for="option in calculationOptions(serie)"
              :key="option.value"
              :value="option.value"
              :disabled="option.disabled"
            >
              {{ option.label }}
            </option>
          </select>
          <p
            v-if="circular"
            :id="`${calculationNoteId}-${index}`"
            class="m-0 mt-1 text-xs text-new-gray-medium"
          >
            {{ $t('Un camembert ou un donut ne montre que des valeurs brutes, une somme ou un comptage.') }}
          </p>
        </div>

        <div
          v-if="calculationNeedsColumn(getSerieCalculation(serie))"
          :ref="(field) => setColumnYField(index, field)"
        >
          <SearchableSelect
            :model-value="columnValue(serie.column_y, columnsOf(serie.resource_id) ?? [])"
            :label="$t('Colonne Y')"
            :placeholder="$t('Rechercher une colonne Y...')"
            :error-text="showColumnYErrors && serieRequiresColumnY(serie, columnsOf) ? columnYMessage(t, serie) : undefined"
            :required="true"
            :options="getSerieColumnYOptions(getSerieCalculation(serie), columnsOf(serie.resource_id) ?? [])"
            :display-value="(opt: ColumnDefinition) => opt.name"
            :get-option-id="(opt: ColumnDefinition) => opt.name"
            :group-by="(opt: ColumnDefinition) => columnTypeLabel(typeConfig, opt.type)"
            :multiple="false"
            class="w-full"
            @update:model-value="(val) => serie.column_y = val?.name ?? ''"
          >
            <template #option="{ option }">
              <component
                :is="columnTypeIcon(typeConfig, option.type)"
                class="inline w-4 h-4 mr-2"
              />
              {{ option.name }}
            </template>
          </SearchableSelect>
        </div>
        <BrandedButton
          v-if="severalSeries"
          color="tertiary"
          size="xs"
          :icon="RiDeleteBinLine"
          :aria-label="$t('Supprimer la série {n}', { n: index + 1 })"
          @click="onRemoveSeries(index)"
        >
          {{ $t('Supprimer la série') }}
        </BrandedButton>
      </component>
      <BrandedButton
        ref="addSeriesButton"
        color="tertiary"
        size="xs"
        :icon="RiAddLine"
        :disabled="!resourceColumns || !seriesAddable"
        :aria-describedby="seriesAddable ? undefined : seriesLimitId"
        @click="onAddSeries"
      >
        {{ $t('Ajouter une série') }}
      </BrandedButton>
      <p
        v-if="!seriesAddable"
        :id="seriesLimitId"
        class="m-0 text-xs text-new-gray-medium"
      >
        {{ circular ? $t('Un camembert ou un donut n’a qu’une seule série.') : $t('{n} séries au plus', { n: MAX_CHART_SERIES }) }}
      </p>
    </fieldset>
  </div>

  <Disclosure
    v-slot="{ open }"
    as="div"
    default-open
    class="min-w-0 border-t border-new-gray-light py-4"
    data-testid="chart-styles"
  >
    <DisclosureButton class="flex items-center gap-1 text-xs font-bold">
      <RiArrowDownSLine
        class="size-3.5 shrink-0 transition-transform motion-reduce:transition-none"
        :class="open ? '' : '-rotate-90'"
        aria-hidden="true"
      />
      {{ $t('Styles') }}
    </DisclosureButton>
    <DisclosurePanel class="mt-4 space-y-4">
      <p
        v-if="circular"
        :id="yStylesNoteId"
        class="m-0 text-xs text-new-gray-medium"
      >
        {{ $t('Le label et les bornes de l’axe Y sont sans effet sur un camembert ou un donut.') }}
      </p>
      <!-- Disabled, not cleared: the Y axis is kept and saved as it is. -->
      <fieldset
        :disabled="circular"
        :aria-describedby="circular ? yStylesNoteId : undefined"
        class="m-0 min-w-0 space-y-4 border-0 p-0"
      >
        <legend class="sr-only">
          {{ $t('Axe Y') }}
        </legend>
        <div>
          <label
            :for="yLabelId"
            class="fr-label"
          >{{ $t('Label de l’axe Y') }}</label>
          <input
            :id="yLabelId"
            v-model="form.y_axis.label"
            type="text"
            class="w-full fr-input"
          >
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label
              :for="yMinId"
              class="fr-label"
            >{{ $t('Minimum') }}</label>
            <input
              :id="yMinId"
              v-model.number="form.y_axis.min"
              type="number"
              step="any"
              class="w-full fr-input"
            >
          </div>
          <div>
            <label
              :for="yMaxId"
              class="fr-label"
            >{{ $t('Maximum') }}</label>
            <input
              :id="yMaxId"
              v-model.number="form.y_axis.max"
              type="number"
              step="any"
              class="w-full fr-input"
            >
          </div>
        </div>
      </fieldset>
      <VisualizationUnitFields
        v-model:unit="form.y_axis.unit"
        v-model:position="form.y_axis.unit_position"
      />
    </DisclosurePanel>
  </Disclosure>
</template>

<script setup lang="ts">
import type { ChartDraftForm, ColumnDefinition, CombinedSort, DataSeriesForm } from '@datagouv/components-next'
import { BrandedButton, CHART_PAGE_SIZE, CIRCULAR_AGGREGATES, Listbox, MAX_CHART_SERIES, SearchableSelect, buildTypeConfig, firstDrawnSeriesIndex, isCircularType, useTranslation } from '@datagouv/components-next'
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/vue'
import { RiAddLine, RiArrowDownLine, RiArrowDownSLine, RiArrowUpLine, RiDeleteBinLine } from '@remixicon/vue'
import type { Component, ComponentPublicInstance } from 'vue'
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue'
import VisualizationUnitFields from './VisualizationUnitFields.vue'
import { aggregateOptions, applySerieCalculation, calculationNeedsColumn, canAddSeries, columnsTakenByOthers, columnYMessage, getSerieCalculation, getSerieColumnYOptions, keepValidSortCombined, serieRequiresColumnY } from '~/utils/charts'
import type { ColumnsOf, SerieCalculation } from '~/utils/charts'
import { columnTypeIcon, columnTypeLabel, columnValue } from '~/utils/columns'
import { addSeries, removeSeries, setColumnX } from '~/utils/visualizationDrafts'

type SortOption = {
  value: CombinedSort
  column: string
  direction: 'asc' | 'desc' | ''
  label: string
  icon: Component | null
}

// The chart fetches at most CHART_PAGE_SIZE groups: a larger limit would show nothing more.
const CHART_MAX_LIMIT = CHART_PAGE_SIZE

const form = defineModel<ChartDraftForm>({ required: true })

const props = defineProps<{
  columnsOf: ColumnsOf
  showColumnYErrors: boolean
  resourceId: string
}>()

const { t } = useTranslation()
const typeConfig = buildTypeConfig(t)

const xAxisTypeId = useId()
const limitId = useId()
const calculationId = useId()
const calculationNoteId = useId()
const xAxisTypeNoteId = useId()
const yLabelId = useId()
const yMinId = useId()
const yMaxId = useId()
const seriesLimitId = useId()
const yStylesNoteId = useId()
const seriesFieldset = useTemplateRef('seriesFieldset')
const addSeriesButton = useTemplateRef('addSeriesButton')

const severalSeries = computed(() => form.value.series.length > 1)
const circular = computed(() => isCircularType(form.value.chart_type))
const seriesAddable = computed(() => canAddSeries(form.value))
// Null while the profile is pending or failed: a new series could pick no column, so the add button waits.
const resourceColumns = computed(() => props.columnsOf(props.resourceId))

const columnYFields: Array<HTMLElement | null> = []

function setColumnYField(index: number, field: Element | ComponentPublicInstance | null) {
  columnYFields[index] = field instanceof HTMLElement ? field : null
}

// From every resource of the series, once by name: a chart created through the API may read several.
const xAxisColumnOptions = computed<Array<ColumnDefinition>>(() => {
  const resourceIds = new Set(form.value.series.map(serie => serie.resource_id))
  const columns = [...resourceIds].flatMap(id => props.columnsOf(id) ?? [])
  return columns.filter((column, index) => columns.findIndex(other => other.name === column.name) === index)
})

const xAxisColumnProxy = computed<ColumnDefinition | null>({
  get: () => columnValue(form.value.x_axis.column_x, xAxisColumnOptions.value),
  set: column => setColumnX(form.value, column),
})

function calculationOptions(serie: DataSeriesForm): Array<{ value: SerieCalculation, label: string, disabled: boolean }> {
  return [
    // udata refuses a pie of averages, minimums or maximums.
    ...aggregateOptions(t, props.columnsOf(serie.resource_id)).map(option => ({ ...option, disabled: option.disabled || (circular.value && !CIRCULAR_AGGREGATES.includes(option.value)) })),
    { value: 'none', label: t('Aucun (valeurs brutes)'), disabled: false },
  ]
}

const sortOptions = computed<SortOption[]>(() => {
  const xAxisColumn = form.value.x_axis.column_x
  const serieIndex = firstDrawnSeriesIndex(form.value, id => props.columnsOf(id) !== null)
  const serie = form.value.series[serieIndex]
  const isCount = serie?.aggregate_y === 'count' && serie.column_y === xAxisColumn
  // A count series uses the X column by convention, yet sorting by its counts is meaningful.
  const serieColumn = isCount ? t('Compter') : serie?.column_y
  // The viewer orders X by that series alone.
  const yAxisColumn = serieColumn && severalSeries.value
    ? t('{column} (série {n})', { column: serieColumn, n: serieIndex + 1 })
    : serieColumn
  const sameColumnAsX = !isCount && xAxisColumn && serie?.column_y === xAxisColumn
  const options: SortOption[] = [
    { value: '', column: '', direction: '', label: t('Aucun'), icon: null },
    { value: 'axis_x-asc', column: xAxisColumn || t('Axe X'), direction: 'asc', label: t('Ascendant'), icon: RiArrowUpLine },
    { value: 'axis_x-desc', column: xAxisColumn || t('Axe X'), direction: 'desc', label: t('Descendant'), icon: RiArrowDownLine },
  ]
  if (!sameColumnAsX) {
    options.push(
      { value: 'axis_y-asc', column: yAxisColumn || t('Axe Y'), direction: 'asc', label: t('Ascendant'), icon: RiArrowUpLine },
      { value: 'axis_y-desc', column: yAxisColumn || t('Axe Y'), direction: 'desc', label: t('Descendant'), icon: RiArrowDownLine },
    )
  }
  return options
})

const sortProxy = computed<SortOption | null>({
  get: () => sortOptions.value.find(o => o.value === form.value.x_axis.sort_combined) ?? null,
  set: (val: SortOption | null) => {
    if (val) {
      form.value.x_axis.sort_combined = val.value
    }
  },
})

/**
 * Empty input means no limit. Out-of-range values are clamped and written back
 * to the field, which Vue would not re-render when the clamped value is unchanged.
 */
function onLimitInput(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value === '') {
    form.value.x_axis.limit = null
    return
  }
  const value = Number(input.value)
  if (!Number.isFinite(value)) return
  const limit = Math.min(CHART_MAX_LIMIT, Math.max(1, Math.trunc(value)))
  form.value.x_axis.limit = limit
  if (input.value !== String(limit)) input.value = String(limit)
}

function focusCalculation(index: number) {
  seriesFieldset.value?.querySelector<HTMLSelectElement>(`[id="${calculationId}-${index}"]`)?.focus()
}

async function onAddSeries() {
  addSeries(form.value, props.resourceId, resourceColumns.value!)
  await nextTick()
  focusCalculation(form.value.series.length - 1)
}

// The removed series' controls are gone: the focus would otherwise fall back to the page.
async function onRemoveSeries(index: number) {
  removeSeries(form.value, index)
  await nextTick()
  if (!resourceColumns.value) focusCalculation(Math.max(index - 1, 0))
  else addSeriesButton.value?.$el.focus()
}

function formatColumnLabel(opt: { column: string, label: string } | null): string {
  if (!opt) return ''
  return `${opt.column}${opt.column ? ' - ' : ''}${opt.label}`
}

function focusColumnY() {
  const field = columnYFields[form.value.series.findIndex(serie => serieRequiresColumnY(serie, props.columnsOf))]
  field?.querySelector('input')?.focus()
  // Focus alone scrolls to the input, leaving its error below it out of view.
  field?.scrollIntoView({ block: 'nearest' })
}

defineExpose({ focusColumnY })

watch(
  sortOptions,
  (newOptions) => {
    form.value.x_axis.sort_combined = keepValidSortCombined(
      form.value.x_axis.sort_combined,
      newOptions.map(option => option.value),
    )
  },
  { immediate: true },
)
</script>
