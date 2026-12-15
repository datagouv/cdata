<template>
  <!-- A license is read, not reused elsewhere: a link to its text, no copy. -->
  <AppLink
    v-if="license?.url"
    :to="license.url"
    class="metadata-link"
  >
    {{ license.title }}
  </AppLink>
  <template v-else-if="license">
    {{ license.title }}
  </template>
  <MetadataEmptyValue v-else />
</template>

<script setup lang="ts">
import type { License } from '../types/licenses'
import AppLink from './AppLink.vue'
import MetadataEmptyValue from './MetadataEmptyValue.vue'

defineProps<{
  license: License | null | undefined
}>()
</script>
