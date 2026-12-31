<template>
  <div class="fr-text--xs">
    <iframe
      :src
      width="100%"
      height="500px"
      style="background-color: transparent;
        border: none;"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  // The Data Fair page to embed.
  src: string
}>()
</script>
