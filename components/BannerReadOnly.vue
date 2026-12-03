<template>
  <SimpleBanner
    v-if="config.public.readOnlyMode"
    type="warning"
    variant="bar"
  >
    {{ $t('Pour des raisons techniques, la création de nouveaux contenus est actuellement désactivée.') }}
    <template #action>
      <a :href="config.public.supportUrl">{{ $t('Contacter le support') }}</a>
    </template>
  </SimpleBanner>
</template>

<script setup lang="ts">
import { SimpleBanner } from '@datagouv/components-next'

const config = useRuntimeConfig()
</script>
