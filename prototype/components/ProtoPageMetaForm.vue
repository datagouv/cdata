<!-- PROTOTYPE pages-playlists : titre, description et couverture d’une page (P2.2, RG-10). L’adresse se lit sans se modifier (écart RG-13). -->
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
    <!-- Écart RG-13 : l’adresse n’est pas modifiable ; le titre et un suffixe aléatoire la composent -->
    <div
      class="fr-input-group"
      data-testid="page-address"
    >
      <p class="fr-label">
        {{ $t('Adresse de la page') }}
        <span class="fr-hint-text">{{ slugFixed ? $t('Fixée à la création de la page.') : $t('Générée d’après le titre, avec un suffixe qui la rend unique. Elle ne changera plus ensuite.') }}</span>
      </p>
      <p class="mt-2 mb-0 text-sm text-gray-plain break-all">
        /organizations/{{ organization.slug }}/pages/{{ content.slug || '…' }}
      </p>
    </div>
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

defineProps<{
  organization: ProtoOrganizationRef
  errors: PageErrors
  // Page déjà créée : l’adresse est fixée
  slugFixed?: boolean
}>()

const content = defineModel<OrgPageContent>({ required: true })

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
