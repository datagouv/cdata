<template>
  <ActivityList
    :id="organization.id"
    :keys="MODIFICATION_ACTIVITY_KEYS"
  />
</template>

<script setup lang="ts">
import { ActivityList, MODIFICATION_ACTIVITY_KEYS, type Organization } from '@datagouv/components-next'

defineProps<{
  organization: Organization
}>()
</script>
