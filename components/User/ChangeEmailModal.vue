<template>
  <ModalWithButton
    v-model="isOpen"
    :title="$t(`Modifier l'adresse email`)"
    size="lg"
    form
    @submit.prevent="($el, _close) => submit(_close)"
  >
    <template #button="{ attrs, listeners }">
      <BrandedButton
        color="secondary"
        size="xs"
        :icon="RiEditLine"
        :disabled="loading"
        :loading="pending"
        v-bind="attrs"
        v-on="listeners"
      >
        {{ $t("Modifier l'adresse email") }}
      </BrandedButton>
    </template>

    <template #default>
      <SimpleBanner
        v-if="getAllErrorsInErrorFields(errors, '')"
        type="danger"
        role="alert"
      >
        {{ getAllErrorsInErrorFields(errors, "") }}
      </SimpleBanner>

      <div>
        <InputGroup
          v-model="newEmail"
          type="email"
          :label="$t('Nouvelle adresse email')"
          :error-text="getAllErrorsInErrorFields(errors, 'new_email')"
          :has-error="!! getAllErrorsInErrorFields(errors, 'new_email')"
          required
        />
        <InputGroup
          v-model="confirmNewEmail"
          type="email"
          :label="$t('Confirmer la nouvelle adresse email')"
          :error-text="getAllErrorsInErrorFields(errors, 'new_email_confirm')"
          :has-error="!! getAllErrorsInErrorFields(errors, 'new_email_confirm')"
          required
        />
      </div>
    </template>

    <template #footer="{ close: _close }">
      <div class="fr-grid-row fr-grid-row--gutters fr-grid-row--right">
        <div class="fr-col-auto">
          <BrandedButton
            color="secondary"
            :disabled="loading"
            @click="_close"
          >
            {{ $t("Annuler") }}
          </BrandedButton>
        </div>
        <div class="fr-col-auto">
          <BrandedButton
            type="submit"
            color="primary"
            :disabled="loading"
          >
            {{ $t("Modifier l'adresse email") }}
          </BrandedButton>
        </div>
      </div>
    </template>
  </ModalWithButton>
</template>

<script setup lang="ts">
import { BrandedButton, SimpleBanner, toast } from '@datagouv/components-next'
import { RiEditLine } from '@remixicon/vue'
import type { FieldsErrors } from '~/types/form'

const { t } = useTranslation()
const config = useRuntimeConfig()
const { $api } = useNuxtApp()

// The form itself answers with a 401 when the session must be reauthenticated.
const { isOpen, pending } = useFreshSessionModal('change_email', 'open', async () => {
  await $api('/change-email')
})

const loading = ref(false)
const errors = ref<FieldsErrors>({})

const newEmail = ref('')
const confirmNewEmail = ref('')

const postApiWithCsrf = usePostApiWithCsrf()
const submit = async (close: () => void) => {
  loading.value = true
  errors.value = {}

  try {
    await postApiWithCsrf('/change-email', {
      new_email: newEmail.value,
      new_email_confirm: confirmNewEmail.value,
    })

    if (config.public.requireEmailConfirmation) {
      toast.success(t('Adresse email modifiée, veuillez valider le changement via le mail reçu.'))
    }
    else {
      toast.success(t('Adresse email modifiée.'))
    }
    close()
  }
  catch (e) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fieldsErrors = (e as any)?.response?._data?.response?.field_errors
    if (fieldsErrors) errors.value = fieldsErrors
  }
  finally {
    loading.value = false
  }
}
</script>
