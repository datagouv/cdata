<template>
  <NotificationLayout
    :icon="RiCheckboxCircleLine"
    :title="$t('Votre adhésion a été acceptée')"
    :notification="notification"
  >
    <p class="m-0 text-xs flex items-center gap-1 truncate">
      {{ $t(`pour rejoindre`) }}
      <OrganizationOwner
        :organization="notification.details.organization as OrganizationReference"
        :with-link="false"
      />
    </p>
  </NotificationLayout>
</template>

<script setup lang="ts">
import { RiCheckboxCircleLine } from '@remixicon/vue'
import type { OrganizationReference } from '@datagouv/components-next'
import type { MembershipAcceptedNotification } from '~/types/notifications'
import NotificationLayout from './NotificationLayout.vue'

defineProps<{
  notification: MembershipAcceptedNotification
}>()
</script>
