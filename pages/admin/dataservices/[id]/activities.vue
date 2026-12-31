<template>
  <ActivityList
    :id="dataservice.id"
    :keys="MODIFICATION_ACTIVITY_KEYS"
  />
</template>

<script setup lang="ts">
import { ActivityList, MODIFICATION_ACTIVITY_KEYS } from '@datagouv/components-next'
import type { Dataservice } from '@datagouv/components-next'

defineProps<{
  dataservice: Dataservice
}>()
</script>
