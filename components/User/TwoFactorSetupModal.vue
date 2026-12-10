<template>
  <ModalWithButton
    v-model="isOpen"
    :title="$t('Authentification deux facteurs')"
    size="lg"
    form
    @submit.prevent="($el, _close) => submit(_close)"
  >
    <template #button="{ attrs, listeners }">
      <BrandedButton
        :disabled="loading"
        :loading="pending"
        v-bind="attrs"
        v-on="listeners"
      >
        {{ isConfigured ? $t('Gérer') : $t('Configurer') }}
      </BrandedButton>
    </template>

    <template #default>
      <p>
        {{ isConfigured ? $t('Reconfigurez votre authentification deux facteurs en scannant le nouveau QR code ci-dessous.') : $t('En plus de votre email et mot de passe, vous allez devoir utiliser un code de double authentification.') }}
      </p>

      <SimpleBanner
        v-if="getAllErrorsInErrorFields(errors, '')"
        type="danger"
        role="alert"
      >
        {{ getAllErrorsInErrorFields(errors, "") }}
      </SimpleBanner>

      <RequiredExplanation />

      <div class="space-y-6">
        <p>
          {{ $t('Ouvrez une application d\'authentification sur votre appareil et scannez le QR code suivant (ou saisissez manuellement le code ci-dessous) pour commencer à recevoir des codes :') }}
        </p>
        <div
          data-testid="qrcode-container"
          style="max-width: 200px;"
          v-html="qrcode"
        />
        <p data-testid="totp-key">
          {{ totpKey }}
        </p>
        <div>
          <InputGroup
            v-model="code"
            data-testid="totp-code-input"
            type="text"
            :label="$t('Code d\'identification')"
            :error-text="getAllErrorsInErrorFields(errors, 'code')"
            :has-error="!! getAllErrorsInErrorFields(errors, 'code')"
            class="w-full !mb-0"
            required
          />
        </div>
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
            :loading="loading"
          >
            {{ isConfigured ? $t("Reconfigurer") : $t("Soumettre") }}
          </BrandedButton>
        </div>
      </div>
    </template>
  </ModalWithButton>
</template>

<script setup lang="ts">
import { BrandedButton, SimpleBanner, toast } from '@datagouv/components-next'

import RequiredExplanation from '~/components/RequiredExplanation/RequiredExplanation.vue'

const { t } = useTranslation()
const me = useMe()
// `me` is reloaded when the modal opens and once the setup succeeds, so the modal, its button
// and the profile follow it together, even after a setup done in another tab
const isConfigured = computed(() => !!me.value.has_two_factor)

const {
  qrcode,
  totpKey,
  code,
  loading,
  errors,
  fetchQRCode,
  validateCode,
} = useTwoFactorSetup()

const { $api } = useNuxtApp()
const { isOpen, pending } = useFreshSessionModal('two_factor', 'setup', async () => {
  // Asks for a fresh session before the setup, when udata requires one
  await $api('/tf-setup')
  await loadMe(me)
  // Not awaited: the modal opens while the QR code loads.
  fetchQRCode()
})

const submit = async (close: () => void) => {
  // Read before `me` is reloaded, which sets it
  const wasConfigured = isConfigured.value
  const success = await validateCode(async () => {
    await loadMe(me)
    close()
  })

  if (success) {
    toast.success(wasConfigured ? t('L\'authentification deux facteurs a été reconfigurée avec succès.') : t('L\'authentification deux facteurs a été configurée avec succès.'))
  }
}
</script>
