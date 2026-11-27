<template>
  <fieldset class="min-w-0 space-y-4">
    <legend class="mb-2 text-xs font-bold">
      {{ $t('Filtres') }}
    </legend>
    <div class="space-y-3">
      <template
        v-for="(group, groupIndex) in filterGroups.groups"
        :key="groupIndex"
      >
        <p
          v-if="groupIndex > 0"
          class="text-xs text-gray-600"
        >
          {{ filterGroups.rootCombinator === 'and' ? $t('et') : $t('ou') }}
        </p>
        <ChartFilterGroup
          :group="group"
          :combinator="innerCombinator"
          :can-remove-group="filterGroups.groups.length > 1"
          :bordered="totalRules > 1"
          :column-options="columnDetails"
          :condition-options="conditionOptions"
          @update:combinator="setInnerCombinator"
          @remove:filter="(i) => removeFilter(groupIndex, i)"
          @add-condition="addCondition(groupIndex)"
          @remove-group="removeGroup(groupIndex)"
        />
      </template>
    </div>
    <div class="flex flex-wrap gap-2">
      <BrandedButton
        v-if="totalRules === 0"
        size="sm"
        color="tertiary-blue"
        :icon="RiAddLine"
        @click="addGroup"
      >
        {{ $t('Ajouter une règle') }}
      </BrandedButton>
      <BrandedButton
        v-if="totalRules > 1"
        size="sm"
        color="tertiary-blue"
        :icon="RiAddLine"
        @click="addGroup"
      >
        {{ $t('Ajouter un groupe') }}
      </BrandedButton>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { BrandedButton, useTranslation } from '@datagouv/components-next'
import type { ColumnDefinition, Filter, FilterCondition, GenericFilter } from '@datagouv/components-next'
import { RiAddLine } from '@remixicon/vue'
import { computed } from 'vue'
import { fromFilterGroups, toFilterGroups } from '~/utils/chartFilters'
import type { FilterColumnOption, FilterGroupCombinator, FilterGroupsState } from '~/utils/chartFilters'
import ChartFilterGroup from '~/components/Charts/ChartFilterGroup.vue'

const props = defineProps<{
  columns: Array<ColumnDefinition>
}>()

const filter = defineModel<GenericFilter | null>({ required: true })

const { t } = useTranslation()

const conditionOptions = ['exact', 'differs', 'is_null', 'is_not_null', 'greater', 'less', 'strictly_greater', 'strictly_less'] satisfies Array<FilterCondition>

const columnDetails = computed<Array<FilterColumnOption>>(() => [
  { key: '', value: t('Colonne'), disabled: true },
  ...props.columns.map(c => ({ key: c.name, value: c.name, disabled: false })),
])

const filterGroups = computed<FilterGroupsState>(() => toFilterGroups(filter.value))

const innerCombinator = computed<FilterGroupCombinator>(() =>
  filterGroups.value.rootCombinator === 'and' ? 'or' : 'and',
)

const totalRules = computed(() =>
  filterGroups.value.groups.reduce((count, group) => count + group.length, 0),
)

/** Every group's combinator select edits the one root value. */
function setInnerCombinator(combinator: FilterGroupCombinator) {
  applyFilterGroups({
    ...filterGroups.value,
    rootCombinator: combinator === 'and' ? 'or' : 'and',
  })
}

function applyFilterGroups(state: FilterGroupsState) {
  filter.value = fromFilterGroups(state)
}

function newEmptyFilter(): Filter {
  return { _cls: 'Filter', column: '', condition: 'exact', value: '' }
}

function addGroup() {
  applyFilterGroups({ ...filterGroups.value, groups: [...filterGroups.value.groups, [newEmptyFilter()]] })
}

function removeGroup(groupIndex: number) {
  applyFilterGroups({ ...filterGroups.value, groups: filterGroups.value.groups.filter((_, i) => i !== groupIndex) })
}

function addCondition(groupIndex: number) {
  const groups = filterGroups.value.groups.map((g, i) => (i === groupIndex ? [...g, newEmptyFilter()] : g))
  applyFilterGroups({ ...filterGroups.value, groups })
}

function removeFilter(groupIndex: number, filterIndex: number) {
  const groups = filterGroups.value.groups.map((g, i) =>
    (i === groupIndex ? g.filter((_, j) => j !== filterIndex) : g))
  applyFilterGroups({ ...filterGroups.value, groups })
}
</script>
