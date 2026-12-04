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
      :hint-text="$t('Obligatoire pour publier. Affichée dans la carte de la page et dans les résultats des moteurs de recherche.')"
      type="textarea"
      :rows="3"
      :error-text="errors.headline"
      :has-error="!!errors.headline"
    />
    <!-- Même champ que la couverture d’un article (DescribePost) ; l’image reste dans ce navigateur -->
    <UploadGroup
      :label="$t('Couverture')"
      type="drop"
      accept="jpg,jpeg,png"
      :hint-text="$t('Taille max : 4 Mo. Formats acceptés : JPG, JPEG, PNG. Affichée dans la carte de la page, sur la page de l’organisation.')"
      show-label
      @change="setFiles"
    />
    <div
      v-if="content.image"
      class="flex flex-col items-center gap-2"
    >
      <img
        :src="content.image"
        class="border mx-auto max-h-40 aspect-video object-cover"
        alt=""
      >
      <BrandedButton
        size="xs"
        color="tertiary"
        :icon="RiDeleteBinLine"
        @click="content.image = null"
      >
        {{ $t('Retirer la couverture') }}
      </BrandedButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton } from '@datagouv/components-next'
import { RiDeleteBinLine } from '@remixicon/vue'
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

// Simulation : l’image est réduite puis gardée dans le navigateur, rien n’est envoyé
async function setFiles(files: Array<File>) {
  const file = files[0]
  if (!file) return
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  content.value.image = canvas.toDataURL('image/jpeg', 0.8)
}
</script>
