<template>
  <div class="flex items-center space-x-2 truncate">
    <OrganizationLogo
      :organization
      :size-class="logoSizeClass"
    />
    <component
      :is="withLink ? CdataLink : 'span'"
      :to="withLink ? organization.page : undefined"
      class="flex-1 min-w-0"
      :class="{ 'link font-bold': withLink }"
    >
      <OrganizationNameWithCertificate
        class="w-full"
        :color-class="nameColor"
        :organization
        size="xs"
      />
    </component>
  </div>
</template>

<script setup lang="ts">
import { OrganizationLogo, OrganizationNameWithCertificate, type Organization, type OrganizationReference } from '@datagouv/components-next'
import CdataLink from './CdataLink.vue'

// The organization on one compact line, in notifications and moderation.
withDefaults(defineProps<{
  organization: Organization | OrganizationReference
  logoSizeClass?: string
  nameColor?: string
  withLink?: boolean
}>(), {
  logoSizeClass: 'size-3',
  withLink: true,
  nameColor: 'text-gray-plain',
})
</script>
