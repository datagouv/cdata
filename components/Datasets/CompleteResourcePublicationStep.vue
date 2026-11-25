<template>
  <div class="fr-p-3w bg-white space-y-6">
    <SimpleBanner
      type="success"
    >
      <template #title>
        {{ $t("Votre ressource communautaire a été créée !") }}
      </template>
      {{ $t("Voir sur la page publique.") }}
    </SimpleBanner>

    <FileCard
      :model-value="resourceToForm(resource, schemas ?? [])"
      :show-edit-and-warning="false"
      :extensions="extensions ?? []"
    />

    <div class="flex justify-end">
      <BrandedButton
        color="primary"
        :href="getResourceExternalUrl(resource.dataset, resource)"
      >
        {{ $t("Voir la page publique") }}
      </BrandedButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, getResourceExternalUrl, SimpleBanner, type CommunityResource, type SchemaResponseData } from '@datagouv/components-next'

defineProps<{
  resource: CommunityResource
}>()

const { data: extensions } = await useAPI<Array<string>>('/api/1/datasets/extensions/')
const { data: schemas } = await useAPI<SchemaResponseData>('/api/1/datasets/schemas/')
</script>
