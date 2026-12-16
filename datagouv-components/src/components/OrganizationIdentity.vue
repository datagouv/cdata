<template>
  <OwnerIdentity
    :name="organization.name"
    :to="organizationUrl || organization.page"
    :as
  >
    <template #image>
      <!-- With badges, the framed logo (3 px padding and 1 px border on each side) is exactly as tall
           as the name line, the gap and the badges: 24 px + 6 px + 24 px badge - 8 px of frame. -->
      <span class="block p-0.75 border border-gray-default rounded bg-white">
        <OrganizationLogo
          :organization
          :size-class="hasBadges ? 'size-[46px]' : 'size-14'"
        />
      </span>
    </template>
    <template
      v-if="hasBadges"
      #badges
    >
      <Tooltip
        v-if="organizationType !== 'other'"
        as="span"
      >
        <OrganizationTypeBadge :type="organizationType" />
        <template #tooltip>
          {{ typeDescription }}
        </template>
      </Tooltip>
      <Tooltip
        v-if="certified"
        as="span"
      >
        <Badge
          tone="primary"
          size="sm"
          :icon="RiCheckboxCircleLine"
          medium
        >
          {{ t('Certifié') }}
        </Badge>
        <template #tooltip>
          {{ t(`L'identité de ce service public est certifiée par {certifier}`, { certifier: componentsConfig.name }) }}
        </template>
      </Tooltip>
    </template>
  </OwnerIdentity>
</template>

<script setup lang="ts">
import { RiCheckboxCircleLine } from '@remixicon/vue'
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useTranslation } from '../composables/useTranslation'
import { useComponentsConfig } from '../config'
import { getOrganizationType, isOrganizationCertified } from '../functions/organizations'
import type { Organization, OrganizationReference } from '../types/organizations'
import Badge from './Badge.vue'
import OrganizationLogo from './OrganizationLogo.vue'
import OrganizationTypeBadge from './OrganizationTypeBadge.vue'
import OwnerIdentity from './OwnerIdentity.vue'
import Tooltip from './Tooltip.vue'

const props = defineProps<{
  organization: Organization | OrganizationReference
  organizationUrl?: RouteLocationRaw
  as?: string
}>()

const { t } = useTranslation()
const componentsConfig = useComponentsConfig()

const organizationType = computed(() => getOrganizationType(props.organization))
const certified = computed(() => isOrganizationCertified(props.organization))
const typeDescription = computed(() => ({
  'public-service': t('Administration, établissement public ou organisme chargé d’une mission de service public.'),
  'local-authority': t('Commune, département, région ou groupement de collectivités.'),
  'association': t('Organisation à but non lucratif.'),
  'company': t('Organisation à but lucratif.'),
  'other': '',
}[organizationType.value]))
const hasBadges = computed(() => organizationType.value !== 'other' || certified.value)
</script>
