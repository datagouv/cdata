<template>
  <div
    class="min-w-0"
    data-testid="visualization-type"
  >
    <fieldset class="m-0 min-w-0">
      <legend class="mb-2 text-xs font-bold">
        {{ $t('Type de visualisation') }}
      </legend>
      <div class="grid grid-cols-2 gap-2">
        <label
          v-for="option in classOptions"
          :key="option.class"
          :class="optionClass(model === option.class)"
        >
          <input
            v-model="model"
            type="radio"
            :name="className"
            :value="option.class"
            class="sr-only"
          >
          <component
            :is="option.icon"
            class="size-4 shrink-0"
            aria-hidden="true"
          />
          {{ option.label }}
        </label>
      </div>
    </fieldset>
    <fieldset
      v-if="model === 'Chart'"
      class="m-0 mt-2 min-w-0"
      data-testid="chart-type"
      :aria-describedby="chartTypeDescribedBy"
    >
      <legend class="sr-only">
        {{ $t('Type de graphique') }}
      </legend>
      <div class="grid grid-cols-2 gap-2">
        <label
          v-for="option in chartTypeOptions"
          :key="option.value"
          :class="optionClass(chartType === option.value, chartTypeLocked)"
        >
          <input
            v-model="chartType"
            type="radio"
            :name="chartTypeName"
            :value="option.value"
            :disabled="chartTypeLocked"
            class="sr-only"
          >
          <component
            :is="option.icon"
            class="size-4 shrink-0"
            aria-hidden="true"
          />
          {{ option.label }}
        </label>
      </div>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import type { DataSeriesType, VisualizationClass } from '@datagouv/components-next'
import { useTranslation, visualizationTypeOptions } from '@datagouv/components-next'
import { RiBarChartLine, RiLineChartLine } from '@remixicon/vue'
import type { Component } from 'vue'
import { useId } from 'vue'

defineProps<{
  chartTypeLocked?: boolean
  chartTypeDescribedBy?: string
}>()

const model = defineModel<VisualizationClass>({ required: true })
const chartType = defineModel<DataSeriesType | null | undefined>('chartType')

const { t } = useTranslation()
const className = useId()
const chartTypeName = useId()
const classOptions = visualizationTypeOptions(t)
const chartTypeOptions = [
  { value: 'histogram', label: t('Histogramme'), icon: RiBarChartLine },
  { value: 'line', label: t('Courbe'), icon: RiLineChartLine },
] satisfies Array<{ value: DataSeriesType, label: string, icon: Component }>

function optionClass(selected: boolean, locked = false) {
  return [
    'inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-2 rounded border px-2 text-[11px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-new-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 motion-reduce:transition-none',
    selected
      ? 'border-new-primary bg-blue-france-contrast font-semibold text-new-primary'
      : ['border-gray-default bg-white text-new-gray-dark', !locked && 'hover:border-new-gray-medium'],
  ]
}
</script>
