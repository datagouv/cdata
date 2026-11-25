<!-- PROTOTYPE pages-playlists : page publique d’une organisation (P2.5, RG-12, RG-13, CL-14).
     Rendue sous l’en-tête de l’organisation, sur toute la largeur comme la présentation ; blocs en lecture seule. -->
<template>
  <ClientOnly>
    <article
      v-if="page"
      class="pb-8 lg:pb-24"
    >
      <div class="container pt-5">
        <NuxtLink
          :to="`/organizations/${organization.slug}/playlists`"
          class="fr-link fr-icon-arrow-left-line fr-link--icon-left text-sm"
        >
          {{ $t('Pages et playlists') }}
        </NuxtLink>
        <header class="mt-4">
          <p class="text-sm font-bold uppercase text-gray-medium mb-1">
            {{ $t('Page') }}
          </p>
          <h2 class="text-3xl font-extrabold mb-2">
            {{ page.name }}
          </h2>
          <p class="text-sm text-gray-medium mb-4">
            <TranslationT keypath="Publiée par {organization} · mise à jour le {date}">
              <template #organization>
                <NuxtLink :to="`/organizations/${organization.slug}`">{{ organization.name }}</NuxtLink>
              </template>
              <template #date>
                <FormattedDate :date="page.published!" />
              </template>
            </TranslationT>
          </p>
          <p class="text-lg max-w-prose mb-0">
            {{ page.headline }}
          </p>
        </header>
      </div>
      <!-- Version publiée seulement : un brouillon de version reste invisible (RG-4) -->
      <EditoBlocs
        :blocs="page.blocs"
        for-organization
        :on-save="readOnly"
      />
    </article>
    <div
      v-else
      class="container bg-white py-12"
    >
      <h2 class="text-xl font-bold">
        {{ $t('Cette page n’existe pas ou n’est pas publiée.') }}
      </h2>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import { FormattedDate, TranslationT, type Organization } from '@datagouv/components-next'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import { usePrototypeStore } from '~/prototype/store'

const props = defineProps<{
  organization: Organization
}>()

const route = useRoute()
const store = usePrototypeStore()

// Vue visiteur : un brouillon n’est pas accessible (RG-3)
const page = computed(() => store.getPublishedPage(props.organization.id, route.params.slug as string))

async function readOnly() {}

useSeoMeta({
  title: computed(() => page.value ? `${page.value.name} - ${props.organization.name}` : undefined),
  description: computed(() => page.value?.headline),
  robots: 'noindex',
})
</script>
