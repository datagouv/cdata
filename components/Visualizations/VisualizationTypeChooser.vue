<template>
  <fieldset
    class="m-0 min-w-0"
    :disabled="disabled"
    :aria-describedby="disabled ? hintId : undefined"
    data-testid="visualization-type"
  >
    <legend class="mb-2 text-xs font-bold">
      {{ $t('Type de visualisation') }}
    </legend>
    <div class="grid max-w-md grid-cols-2 gap-2">
      <label
        v-for="option in options"
        :key="option.class"
        class="inline-flex min-h-[38px] items-center justify-center gap-2 rounded border px-2 text-[11px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-new-primary motion-reduce:transition-none"
        :class="[
          model === option.class
            ? 'border-new-primary bg-blue-france-contrast font-semibold text-new-primary'
            : 'border-gray-default bg-white text-new-gray-dark',
          disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:border-new-gray-medium',
        ]"
      >
        <input
          v-model="model"
          type="radio"
          :name="name"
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
    <p
      v-if="disabled"
      :id="hintId"
      class="mb-0 mt-2 text-xs text-new-gray-medium"
    >
      {{ $t('Le type ne peut plus être modifié après l’enregistrement.') }}
    </p>
  </fieldset>
</template>

<script setup lang="ts">
import type { VisualizationClass } from '@datagouv/components-next'
import { useTranslation, visualizationTypeOptions } from '@datagouv/components-next'
import { useId } from 'vue'

defineProps<{
  disabled?: boolean
}>()

const model = defineModel<VisualizationClass>({ required: true })

const { t } = useTranslation()
const name = useId()
const hintId = useId()
const options = visualizationTypeOptions(t)
</script>
