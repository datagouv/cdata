<template>
  <div class="container">
    <Breadcrumb>
      <BreadcrumbItem to="/">
        {{ $t('Accueil') }}
      </BreadcrumbItem>
      <BreadcrumbItem>{{ breadcrumb }}</BreadcrumbItem>
    </Breadcrumb>
    <header class="text-center my-8 md:my-16 md:mx-[10%]">
      <h1 class="!text-3xl md:!text-4.5xl !font-extrabold !mb-6 text-balance">
        {{ title }}
      </h1>
      <p class="md:mx-[15%] font-spectral text-xl/6 md:text-2xl/[30px] italic mb-0">
        {{ description }}
      </p>
    </header>
  </div>
</template>

<script setup lang="ts">
import Breadcrumb from '~/components/Breadcrumb/Breadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'

defineProps<{
  breadcrumb: string
  title: string
  description: string
}>()
</script>
