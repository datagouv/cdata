<template>
  <form
    class="fr-p-3w bg-white"
    :inert="loading"
    novalidate
    @submit.prevent="submit"
  >
    <RequiredExplanation />
    <fieldset class="fr-fieldset min-w-0">
      <div class="fr-fieldset__element">
        <InputGroup
          v-model="form.name"
          :label="$t('Titre de la page')"
          :required="true"
          :hint-text="titleHint"
          :has-error="!!getFirstError('name')"
          :error-text="getFirstError('name')"
          @blur="touch('name')"
        />
      </div>
      <div class="fr-fieldset__element">
        <InputGroup
          v-model="form.headline"
          :label="$t('Description')"
          type="textarea"
          :rows="3"
          :required="published"
          :hint-text="published
            ? $t('Affichée dans la carte de la page et dans les résultats des moteurs de recherche.')
            : $t('Obligatoire pour publier. Affichée dans la carte de la page et dans les résultats des moteurs de recherche.')"
          :has-error="!!getFirstError('headline')"
          :error-text="getFirstError('headline')"
          @blur="touch('headline')"
        />
      </div>
      <div class="fr-fieldset__element">
        <UploadGroup
          :key="imagePreview"
          :label="$t('Couverture')"
          type="drop"
          accept=".jpg,.jpeg,.png"
          :hint-text="$t('Taille max : 4 Mo. Formats acceptés : JPG, JPEG, PNG. Affichée dans la carte de la page, sur la page de l’organisation.')"
          show-label
          @change="(files: Array<File>) => form.image = files[0] ?? form.image"
        />
        <img
          v-if="imagePreview"
          :src="imagePreview"
          class="border mx-auto max-h-40 aspect-video object-cover"
          alt=""
        >
      </div>
    </fieldset>
    <div class="flex justify-end">
      <BrandedButton
        type="submit"
        :loading
      >
        {{ submitLabel }}
      </BrandedButton>
    </div>
    <slot />
  </form>
</template>

<script setup lang="ts">
import { BrandedButton } from '@datagouv/components-next'
import { useObjectUrl } from '@vueuse/core'
import type { OrganizationPageForm } from '~/types/posts'

const props = defineProps<{
  submitLabel: string
  // A published page needs a description (udata refuses to publish one without).
  published: boolean
  // Shown at creation only: once created, the address of the page is fixed.
  creation?: boolean
  loading?: boolean
}>()
const pageForm = defineModel<OrganizationPageForm>({ required: true })
const emit = defineEmits<{
  submit: [OrganizationPageForm]
}>()

const { t } = useTranslation()

// At creation, the title also fills the first title bloc of the page, which is edited on the page
// afterwards.
const titleHint = computed(() => props.creation
  ? t('L’adresse de la page reprend son titre, et ne change plus ensuite.')
  : t('Affiché dans la carte de la page et dans le fil d’Ariane. Le titre en tête de la page se modifie sur la page elle-même.'))

const isPublished = computed(() => props.published)
const { form, touch, getFirstError, validate } = useForm(pageForm, {
  name: [required()],
  headline: [ruleIf(isPublished, required())],
})

const localImage = useObjectUrl(() => typeof form.value.image === 'string' ? null : form.value.image)
const imagePreview = computed(() => typeof form.value.image === 'string' ? form.value.image : localImage.value)

async function submit() {
  if (await validate()) {
    emit('submit', form.value)
  }
}
</script>
