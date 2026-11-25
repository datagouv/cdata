<!-- PROTOTYPE pages-playlists : titre, URL et description d’une page (P2.2, RG-10, RG-13, CL-7). -->
<template>
  <div class="p-6 bg-white">
    <InputGroup
      v-model="content.name"
      :label="$t('Titre')"
      :required="true"
      :spellcheck="false"
      :error-text="errors.name"
      :has-error="!!errors.name"
    />
    <!-- RG-13 : l’URL est rattachée à l’organisation ; proposée d’après le titre tant qu’elle n’est pas modifiée -->
    <InputGroup
      v-model="content.slug"
      :label="$t('URL')"
      :required="true"
      :spellcheck="false"
      :hint-text="$t('Adresse de la page : {url}', { url: `/organizations/${organization.slug}/pages/${slugify(content.slug) || '…'}` })"
      :error-text="errors.slug"
      :has-error="!!errors.slug"
      @update:model-value="slugTouched = true"
    />
    <InputGroup
      v-model="content.headline"
      :label="$t('Description')"
      :required="true"
      :hint-text="$t('Obligatoire pour publier. Affichée sous le titre de la page et dans les résultats de recherche.')"
      type="textarea"
      :rows="3"
      :error-text="errors.headline"
      :has-error="!!errors.headline"
    />
  </div>
</template>

<script setup lang="ts">
import type { PageErrors } from '~/prototype/pageRules'
import type { OrgPageContent, ProtoOrganizationRef } from '~/prototype/types'
import { slugify } from '~/utils/headings'

const props = defineProps<{
  organization: ProtoOrganizationRef
  errors: PageErrors
  // Page déjà publiée : l’URL ne suit plus le titre (écart RG-13 : la changer casse l’ancienne)
  slugLocked?: boolean
}>()

const content = defineModel<OrgPageContent>({ required: true })

const slugTouched = ref(props.slugLocked || !!content.value.slug)
watch(() => content.value.name, (name) => {
  if (!slugTouched.value) content.value.slug = slugify(name)
})
</script>
