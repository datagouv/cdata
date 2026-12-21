<template>
  <ActivityList
    :id="dataset.id"
    :keys="MODIFICATION_ACTIVITY_KEYS"
  />
</template>

<script setup lang="ts">
import { ActivityList, MODIFICATION_ACTIVITY_KEYS, type Dataset } from '@datagouv/components-next'

defineProps<{
  dataset: Dataset
}>()
</script>
