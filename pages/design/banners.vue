<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/design">
        {{ $t('Système de design') }}
      </BreadcrumbItem>
      <BreadcrumbItem to="/design/banners">
        {{ $t('Bannières') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <h1 class="mb-1">
      Bannières
    </h1>
    <p class="text-gray-medium mb-10">
      Signaler une information, une conséquence ou un problème à côté de ce qu’il concerne, et proposer l’action qui va avec.
    </p>

    <DSBannerDoc />
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import DSBannerDoc from '~/design-system/BannerDoc.vue'
</script>
