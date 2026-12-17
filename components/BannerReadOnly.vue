<template>
  <NoticeBanner
    v-if="config.public.readOnlyMode"
    type="warning"
  >
    {{ $t('Pour des raisons techniques, la création de nouveaux contenus est actuellement désactivée.') }}
    <template #action>
      <a :href="config.public.supportUrl">{{ $t('Contacter le support') }}</a>
    </template>
  </NoticeBanner>
</template>

<script setup lang="ts">
import { NoticeBanner } from '@datagouv/components-next'

const config = useRuntimeConfig()
</script>
