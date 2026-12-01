<template>
  <div class="contact-point">
    <component
      :is="link ? 'a' : 'span'"
      :href="link"
      :rel="link ? 'ugc nofollow noopener' : undefined"
      :target="link ? '_blank' : undefined"
      :title="label"
    >
      {{ label || t('Contact non renseigné') }}
    </component>
    <span
      v-if="role"
      class="contact-point__role"
    >{{ role }}</span>
  </div>
</template>

<script setup lang="ts">
import type { ContactPoint } from '@datagouv/components-next'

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

<style scoped>
.contact-point {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  min-width: 0;
  font-family: var(--font-marianne);
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  overflow-wrap: anywhere;
}

.contact-point a,
.contact-point a:visited {
  color: var(--color-gray-title);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  background-image: none;
  overflow-wrap: anywhere;
  --underline-img: none;
}

.contact-point a:hover,
.contact-point a:active,
.contact-point a:focus-visible {
  color: var(--color-new-primary);
}

.contact-point a:focus-visible {
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
}

.contact-point__role {
  color: var(--color-gray-secondary);
  font-size: 12px;
  line-height: 18px;
}
</style>
