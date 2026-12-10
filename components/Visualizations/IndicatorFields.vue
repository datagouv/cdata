<template>
  <div class="min-w-0 border-t border-new-gray-light py-4">
    <fieldset class="m-0 min-w-0 space-y-4">
      <legend class="mb-2 text-xs font-bold">
        {{ $t('Valeur') }}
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
            v-for="option in aggregateOptions(t, columns)"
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
          :model-value="columnValue(form.column, columns ?? [])"
          :label="$t('Colonne')"
          :placeholder="$t('Rechercher une colonne...')"
          :hint-text="needsColumn ? undefined : $t('Facultatif : sans colonne, toutes les lignes sont comptées.')"
          :error-text="columnError"
          :required="needsColumn"
          :options="indicatorColumnOptions(form.aggregate, columns ?? [])"
          :display-value="(option: ColumnDefinition) => option.name"
          :get-option-id="(option: ColumnDefinition) => option.name"
          :group-by="(option: ColumnDefinition) => columnTypeLabel(typeConfig, option.type)"
          :multiple="false"
          class="w-full"
          @update:model-value="(column) => form.column = column?.name ?? null"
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

      <VisualizationUnitFields
        v-model:unit="form.unit"
        v-model:position="form.unit_position"
      />
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import type { ColumnDefinition } from '@datagouv/components-next'
import { SearchableSelect, aggregateNeedsColumn, buildTypeConfig, useTranslation } from '@datagouv/components-next'
import { computed, useId, useTemplateRef, watch } from 'vue'
import VisualizationUnitFields from './VisualizationUnitFields.vue'
import { aggregateOptions } from '~/utils/charts'
import { columnTypeIcon, columnTypeLabel, columnValue } from '~/utils/columns'
import { indicatorColumnOptions, keepIndicatorColumn } from '~/utils/indicators'
import type { IndicatorDraftForm } from '~/utils/visualizationDrafts'

const form = defineModel<IndicatorDraftForm>({ required: true })

const props = defineProps<{
  // null while the profile is pending or failed: unknown columns keep the stored column, still shown and saved.
  columns: Array<ColumnDefinition> | null
  columnError?: string
}>()

const { t } = useTranslation()
const typeConfig = buildTypeConfig(t)

const aggregateId = useId()

const needsColumn = computed(() => aggregateNeedsColumn(form.value.aggregate))
const columnField = useTemplateRef('columnField')

watch(() => form.value.aggregate, (aggregate) => {
  if (props.columns) form.value.column = keepIndicatorColumn(form.value.column, aggregate, props.columns)
})

function focusColumn() {
  columnField.value?.querySelector('input')?.focus()
  // Focus alone scrolls to the input, leaving its error below it out of view.
  columnField.value?.scrollIntoView({ block: 'nearest' })
}

defineExpose({ focusColumn })
</script>
