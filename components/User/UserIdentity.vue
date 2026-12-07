<template>
  <OwnerIdentity
    :name
    :href="isDeleted ? undefined : user.page"
  >
    <template #image>
      <!-- A person is shown in a circle, framed like an organization logo without badges
           (56 px image, 3 px padding, 1 px border). -->
      <span
        v-if="isDeleted"
        class="flex items-center justify-center size-16 p-0.75 border border-gray-default rounded-full bg-white text-gray-medium"
      >
        <RiUserLine class="size-6" />
      </span>
      <span
        v-else
        class="block p-0.75 border border-gray-default rounded-full bg-white [&_img]:border-0 [&_img]:rounded-full"
      >
        <Avatar
          :user
          :size="56"
          rounded
        />
      </span>
    </template>
  </OwnerIdentity>
</template>

<script setup lang="ts">
import { Avatar, isDeletedUser, type User, type UserReference } from '@datagouv/components-next'
import { RiUserLine } from '@remixicon/vue'
import OwnerIdentity from '~/components/OwnerIdentity.vue'

const props = defineProps<{
  user: User | UserReference
}>()

const { t } = useTranslation()

const isDeleted = computed(() => isDeletedUser(props.user))
const name = computed(() => isDeleted.value ? t('Compte supprimé') : `${props.user.first_name} ${props.user.last_name}`)
</script>
