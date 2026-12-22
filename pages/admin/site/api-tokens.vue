<template>
  <div>
    <AdminBreadcrumb>
      <BreadcrumbItem>{{ $t('Clés d’API') }}</BreadcrumbItem>
    </AdminBreadcrumb>
    <h1 class="text-2xl font-extrabold text-gray-title mb-5">
      {{ $t('Clés d’API de la plateforme') }}
    </h1>
    <PaddedContainer class="!p-5">
      <ApiTokensSection platform />
    </PaddedContainer>
  </div>
</template>

<script setup lang="ts">
import { PaddedContainer } from '@datagouv/components-next'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ApiTokensSection from '~/components/User/ApiTokensSection.vue'

if (!isMeAdmin()) throw createError({ statusCode: 403 })
</script>
