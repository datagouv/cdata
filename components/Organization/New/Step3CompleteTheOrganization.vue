<template>
  <PaddedContainer>
    <SimpleBanner
      type="success"
    >
      <template #title>
        {{ $t('Votre organisation a été créée !') }}
      </template>
      {{ $t('Vous pouvez maintenant publier du contenu ou inviter des membres à rejoindre votre organisation.') }}
    </SimpleBanner>
    <article class="my-6 p-6 !border border-neutral-200 fr-enlarge-link">
      <div class="fr-grid-row fr-grid-row--gutters fr-grid-row--top">
        <div class="fr-col-auto">
          <OrganizationLogo
            :organization
            size-class="size-16"
          />
        </div>
        <div class="fr-col">
          <h4 class="fr-mb-1v fr-grid-row">
            <a
              :href="organization.page"
              class="text-gray-title"
            >
              {{ organization.name }}
              <small v-if="organization.acronym">{{ organization.acronym }}</small>
            </a>
          </h4>
          <TextClamp
            class="fr-mt-1w fr-mb-2w fr-hidden fr-unhidden-sm overflow-wrap-anywhere"
            :auto-resize="true"
            :text="removeMarkdownSync(organization.description)"
            :max-lines="2"
          />
        </div>
      </div>
    </article>
    <div class="fr-grid-row fr-grid-row--right gap-3">
      <BrandedButton
        color="secondary"
        :href="`${organization.page}/presentation`"
      >
        {{ $t("Gérer l’organisation") }}
      </BrandedButton>
      <BrandedButton
        href="/admin/reuses/new"
        color="primary"
      >
        {{ $t("Publier une réutilisation") }}
      </BrandedButton>
      <BrandedButton
        href="/admin/datasets/new"
        color="primary"
      >
        {{ $t("Publier un jeu de données") }}
      </BrandedButton>
    </div>
    <SimpleBanner
      v-if="errors?.length"
      type="danger"
      role="alert"
      class="my-4"
    >
      <template #title>
        {{ $t('Corrigez ce point pour continuer | Corrigez ces {n} points pour continuer', { n: errors.length }) }}
      </template>
      <ul v-if="errors.length > 1">
        <li
          v-for="error in errors"
          :key="error"
        >
          {{ error }}
        </li>
      </ul>
      <template v-else>
        {{ errors[0] }}
      </template>
    </SimpleBanner>
  </PaddedContainer>
</template>

<script setup lang="ts">
import { BrandedButton, OrganizationLogo, PaddedContainer } from '@datagouv/components-next'
import { removeMarkdownSync, SimpleBanner, type Organization } from '@datagouv/components-next'

defineProps<{
  organization: Organization
  errors?: Array<string>
}>()
</script>
