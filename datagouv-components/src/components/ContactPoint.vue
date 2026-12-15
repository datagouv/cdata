<template>
  <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1 min-w-0 font-marianne text-sm/5.5 font-normal wrap-anywhere">
    <component
      :is="link ? 'a' : 'span'"
      :href="link"
      :rel="link ? 'ugc nofollow noopener' : undefined"
      :class="{ 'metadata-link': link }"
    >
      {{ label || t('Contact non renseigné') }}
    </component>
    <template v-if="role">
      <span class="sr-only">, </span>
      <span class="text-gray-secondary text-xs/4.5">{{ role }}</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslation } from '../composables/useTranslation'
import type { ContactPoint } from '../types/contact_point'

const props = defineProps<{
  contact: ContactPoint
}>()

const { t } = useTranslation()

const link = computed(() => {
  if (props.contact.email) return `mailto:${props.contact.email}`
  if (props.contact.contact_form) return props.contact.contact_form
  return null
})

const label = computed(() => props.contact.name || props.contact.email || props.contact.contact_form)

const role = computed(() => ({
  contact: t('Contact'),
  creator: t('Créateur'),
  publisher: t('Éditeur'),
  rightsHolder: t('Détenteur des droits'),
  custodian: t('Gestionnaire'),
  distributor: t('Distributeur'),
  originator: t('Producteur'),
  principalInvestigator: t('Investigateur principal'),
  processor: t('Exécutant'),
  resourceProvider: t('Fournisseur'),
  user: t('Utilisateur'),
}[props.contact.role]))
</script>
