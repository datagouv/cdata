<template>
  <ModalWithButton
    v-model="isOpen"
    :title="$t('Droits de {name}', { name: fullName })"
    size="lg"
    form
    @submit.prevent="save"
  >
    <template #button="{ attrs, listeners }">
      <BrandedButton
        v-bind="attrs"
        :icon="RiShieldKeyholeLine"
        :icon-only="!!organizationId"
        :title="$t('Gérer les droits de {name}', { name: fullName })"
        :loading="pending"
        color="tertiary"
        size="xs"
        v-on="listeners"
      >
        {{ $t('Gérer les droits') }}
      </BrandedButton>
    </template>
    <p class="text-sm text-gray-medium">
      {{ organizationId ? $t('Ces droits complètent le rôle du membre et ses affectations.') : $t('Ces droits s’ajoutent aux droits liés aux organisations et aux contenus personnels.') }}
    </p>
    <GrantEditor
      v-if="isOpen"
      v-model="grants"
      :organization-id
      :user-id="user.id"
    />
    <template #footer="{ close }">
      <div class="w-full flex justify-end gap-2">
        <BrandedButton
          color="secondary"
          :disabled="saving"
          @click="close"
        >
          {{ $t('Annuler') }}
        </BrandedButton>
        <BrandedButton
          type="submit"
          :loading="saving"
        >
          {{ $t('Enregistrer') }}
        </BrandedButton>
      </div>
    </template>
  </ModalWithButton>
</template>

<script setup lang="ts">
import { BrandedButton, toast } from '@datagouv/components-next'
import { RiShieldKeyholeLine } from '@remixicon/vue'
import { FetchError } from 'ofetch'
import type { Grant } from '~/types/permissions'
import GrantEditor from './GrantEditor.vue'

const props = defineProps<{ user: { id: string, first_name: string, last_name: string }, organizationId?: string }>()
const fullName = computed(() => `${props.user.first_name} ${props.user.last_name}`)
const { $api } = useNuxtApp()
const { t } = useTranslation()
const grants = ref<Grant[]>([])
const previous = ref<Grant[]>([])
const saving = ref(false)
const url = computed(() => props.organizationId
  ? `/api/1/permissions/organizations/${props.organizationId}/members/${props.user.id}/`
  : `/api/1/permissions/users/${props.user.id}/`)
const { isOpen, pending } = useFreshSessionModal('permissions', props.user.id, async () => {
  await $api('/api/1/me/fresh/')
  try {
    previous.value = (await $api<{ grants: Grant[] }>(url.value)).grants
    grants.value = previous.value.map(grant => ({ ...grant }))
  }
  catch (error) {
    toast.error(t('Impossible de charger les droits.'))
    throw error
  }
})
async function save() {
  saving.value = true
  try {
    await $api(url.value, { method: 'PUT', body: { grants: grants.value, previous_grants: previous.value } })
    toast.success(t('Droits enregistrés.'))
    isOpen.value = false
  }
  catch (error) {
    if (error instanceof FetchError && error.statusCode === 409) {
      isOpen.value = false
      toast.error(t('Les droits ont changé. Rouvrez la fenêtre pour consulter les nouveaux droits.'))
      return
    }
    toast.error(t('Impossible d’enregistrer les droits. Vérifiez le périmètre sélectionné.'))
  }
  finally {
    saving.value = false
  }
}
</script>
