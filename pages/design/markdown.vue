<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/markdown">
        {{ $t('Rendu Markdown') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <h1 class="mb-1">
      Rendu Markdown
    </h1>
    <p class="text-gray-medium mb-10">
      Afficher le Markdown des descriptions, des articles et des réponses de l’agent : MarkdownViewer, sur le modèle de GitHub et aux règles des métadonnées.
    </p>

    <DSMarkdownDoc />
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DSMarkdownDoc from '~/design-system/MarkdownDoc.vue'
</script>
