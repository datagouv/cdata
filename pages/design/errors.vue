<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/errors">
        {{ $t("Pages d'erreur") }}
      </BreadcrumbItem>
    </Breadcrumb>
    <h1 class="mb-1">
      Pages d'erreur
    </h1>
    <p class="text-gray-medium mb-10">
      Ce que voit une personne quand une page ne peut pas s’afficher, selon le code HTTP. Rendu par error.vue, sous l’en-tête du site.
    </p>

    <DSErrorPagesDoc />
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DSErrorPagesDoc from '~/design-system/ErrorPagesDoc.vue'
</script>
