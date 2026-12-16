<template>
  <OwnerIdentity
    :name
    :to="isDeleted ? undefined : user.page"
  >
    <template #image>
      <!-- A person is shown in a circle, framed like the logo of an organization with badges
           (46 px image, 3 px padding, 1 px border): the usual producer of the side metadata, so a
           user does not look bigger than an organization. -->
      <span
        v-if="isDeleted"
        class="flex items-center justify-center size-[54px] p-0.75 border border-gray-default rounded-full bg-white text-gray-medium"
      >
        <RiUserLine class="size-6" />
      </span>
      <span
        v-else
        class="block p-0.75 border border-gray-default rounded-full bg-white [&_img]:border-0 [&_img]:rounded-full"
      >
        <Avatar
          :user
          :size="46"
          rounded
        />
      </span>
    </template>
  </OwnerIdentity>
</template>

<script setup lang="ts">
import { RiUserLine } from '@remixicon/vue'
import { computed } from 'vue'
import { useTranslation } from '../composables/useTranslation'
import { isDeletedUser } from '../functions/users'
import type { User, UserReference } from '../types/users'
import Avatar from './Avatar.vue'
import OwnerIdentity from './OwnerIdentity.vue'

const props = defineProps<{
  user: User | UserReference
}>()

const { t } = useTranslation()

const isDeleted = computed(() => isDeletedUser(props.user))
const name = computed(() => isDeleted.value ? t('Compte supprimé') : `${props.user.first_name} ${props.user.last_name}`)
</script>
