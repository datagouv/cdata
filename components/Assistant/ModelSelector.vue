<template>
  <Listbox
    :model-value="activeModel"
    :options
    :display-value="model => model?.label ?? ''"
    :label="t('Modèle de l’assistant')"
    hide-label
    :disabled
    placement="top-start"
    button-class="flex h-6 max-w-[150px] items-center rounded-full border border-gray-default bg-transparent px-1.5 text-[11px] leading-4 text-new-gray-medium hover:bg-gray-some hover:text-new-gray-dark disabled:cursor-not-allowed disabled:opacity-60"
    options-width-class="w-[230px]"
    data-testid="assistant-model-selector"
    @update:model-value="model => model && emit('update:modelValue', model.id)"
  >
    <template #button>
      <!-- Clicks land on the button: the confirmation dialog gives the focus back to the last element clicked. -->
      <span class="pointer-events-none truncate">{{ activeModel?.label }}</span>
      <RiArrowDownSLine
        class="ml-1 size-3.5 shrink-0"
        aria-hidden="true"
      />
    </template>
  </Listbox>
</template>

<script setup lang="ts">
import { RiArrowDownSLine } from '@remixicon/vue'
import { computed } from 'vue'
import { Listbox, useTranslation } from '@datagouv/components-next'
import type { AssistantModel } from './useAssistantModels'

const props = defineProps<{
  models: ReadonlyArray<Readonly<AssistantModel>>
  modelValue: string | null
  disabled: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', id: string): void
}>()

const { t } = useTranslation()

const options = computed(() => [...props.models])
const activeModel = computed(() => props.models.find(model => model.id === props.modelValue) ?? null)
</script>
