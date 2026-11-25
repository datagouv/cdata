<!-- PROTOTYPE pages-playlists : affichage public d’une page d’organisation (P2.5), partagé par la route publique et l’aperçu de l’éditeur. -->
<template>
  <article class="pb-8 lg:pb-24">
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
          {{ content.name }}
        </h2>
        <p
          v-if="date"
          class="text-sm text-gray-medium mb-4"
        >
          <TranslationT keypath="Publiée par {organization} · mise à jour le {date}">
            <template #organization>
              <NuxtLink :to="`/organizations/${organization.slug}`">{{ organization.name }}</NuxtLink>
            </template>
            <template #date>
              <FormattedDate :date />
            </template>
          </TranslationT>
        </p>
        <p class="text-lg max-w-prose mb-0">
          {{ content.headline }}
        </p>
      </header>
    </div>
    <EditoBlocs
      :blocs="content.blocs"
      for-organization
      :on-save="readOnly"
    />
  </article>
</template>

<script setup lang="ts">
import { FormattedDate, TranslationT } from '@datagouv/components-next'
import EditoBlocs from '~/components/Pages/EditoBlocs.vue'
import type { OrgPageContent, ProtoOrganizationRef } from '~/prototype/types'

defineProps<{
  content: OrgPageContent
  organization: Pick<ProtoOrganizationRef, 'slug' | 'name'>
  // Date de publication ; absente pour l’aperçu d’un brouillon jamais publié
  date: string | null
}>()

async function readOnly() {}
</script>
