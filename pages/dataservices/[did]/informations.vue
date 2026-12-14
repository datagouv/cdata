<template>
  <DataserviceTechnicalSection :dataservice />
</template>

<script setup lang="ts">
import type { Dataservice } from '@datagouv/components-next'
import DataserviceTechnicalSection from '~/components/Dataservices/DataserviceTechnicalSection.vue'

defineProps<{ dataservice: Dataservice }>()

useSeoMeta({ robots: 'noindex' })
</script>
