<template>
  <!-- The side column of an object page (dataset, API, reuse): its blocks are 16 px apart, and
       min-w-0 lets a long technical value truncate instead of widening the column. Named, since
       a dataset page has a second complementary landmark: the resource explorer. -->
  <aside
    class="flex w-full min-w-0 flex-col gap-4"
    :aria-label="t('Métadonnées')"
  >
    <slot />
  </aside>
</template>

<script setup lang="ts">
import { useTranslation } from '../composables/useTranslation'

const { t } = useTranslation()
</script>
