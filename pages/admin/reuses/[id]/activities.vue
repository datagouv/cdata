<template>
  <ActivityList
    :id="reuse.id"
    :keys="MODIFICATION_ACTIVITY_KEYS"
  />
</template>

<script setup lang="ts">
import { ActivityList, MODIFICATION_ACTIVITY_KEYS, type Reuse } from '@datagouv/components-next'

defineProps<{
  reuse: Reuse
}>()
</script>
