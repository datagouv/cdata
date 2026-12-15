<template>
  <div class="grid grid-cols-2 gap-4">
    <div>
      <label
        :for="unitId"
        class="fr-label"
      >{{ $t('Unité') }}</label>
      <input
        :id="unitId"
        v-model="unit"
        type="text"
        class="w-full fr-input"
        :placeholder="$t('ex: €, %, kg')"
      >
    </div>
    <div>
      <label
        :for="positionId"
        class="fr-label"
      >{{ $t('Position') }}</label>
      <select
        :id="positionId"
        v-model="position"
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
</template>

<script setup lang="ts">
import type { UnitPosition } from '@datagouv/components-next'
import { useId } from 'vue'

const unit = defineModel<string | null>('unit', { required: true })
const position = defineModel<UnitPosition | null>('position', { required: true })

const unitId = useId()
const positionId = useId()
</script>
