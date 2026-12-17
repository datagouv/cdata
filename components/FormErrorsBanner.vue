<template>
  <!-- Nothing without errors: an empty alert would still be announced -->
  <SimpleBanner
    v-if="errors?.length"
    type="danger"
    role="alert"
  >
    <template v-if="errors.length > 1">
      <p>
        {{ $t('Corrigez ces {n} points pour continuer :', { n: errors.length }) }}
      </p>
      <ul>
        <li
          v-for="(error, index) in errors"
          :key="index"
        >
          {{ error }}
        </li>
      </ul>
    </template>
    <template v-else>
      {{ errors[0] }}
    </template>
  </SimpleBanner>
</template>

<script setup lang="ts">
import { SimpleBanner } from '@datagouv/components-next'

defineProps<{
  errors?: Array<string>
}>()
</script>
