<template>
  <div
    class="group/owner flex gap-3 min-w-0 text-gray-title font-marianne"
    :class="name.length > 64 ? 'items-start' : 'items-center'"
  >
    <!-- Same layout as OrganizationOwner, with a round avatar: a person is shown in a circle.
         Framed like an organization logo without badges (56 px image, 3 px padding, 1 px border). -->
    <span
      v-if="isDeleted"
      class="flex flex-none items-center justify-center size-16 p-0.75 border border-gray-default rounded-full bg-white text-gray-medium"
      aria-hidden="true"
    >
      <RiUserLine class="size-6" />
    </span>
    <a
      v-else
      :href="user.page"
      class="block flex-none p-0.75 border border-gray-default rounded-full leading-0 bg-white bg-none [&_img]:border-0 [&_img]:rounded-full"
      data-owner-avatar
      tabindex="-1"
      aria-hidden="true"
    >
      <Avatar
        :user
        :size="56"
        rounded
      />
    </a>
    <component
      :is="isDeleted ? 'span' : 'a'"
      :href="isDeleted ? undefined : user.page"
      class="min-w-0 text-base font-normal wrap-anywhere"
      :class="{
        'text-gray-medium': isDeleted,
        'bg-none text-gray-title underline decoration-1 underline-offset-3 hover:text-new-primary active:text-new-primary focus-visible:text-new-primary group-has-[[data-owner-avatar]:hover]/owner:text-new-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus focus-visible:rounded-xs': !isDeleted,
      }"
    >
      {{ name }}
    </component>
  </div>
</template>

<script setup lang="ts">
import { Avatar, isDeletedUser, type User, type UserReference } from '@datagouv/components-next'
import { RiUserLine } from '@remixicon/vue'

const props = defineProps<{
  user: User | UserReference
}>()

const { t } = useTranslation()

const isDeleted = computed(() => isDeletedUser(props.user))
const name = computed(() => isDeleted.value ? t('Compte supprimé') : `${props.user.first_name} ${props.user.last_name}`)
</script>
