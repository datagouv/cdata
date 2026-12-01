<template>
  <div
    class="user-owner"
    :data-long-name="name.length > 64"
  >
    <!-- Same layout as OrganizationOwner, with a round avatar: a person is shown in a circle. -->
    <span
      v-if="isDeleted"
      class="user-owner__avatar user-owner__avatar--empty"
      aria-hidden="true"
    >
      <RiUserLine class="size-6" />
    </span>
    <component
      :is="withLink ? 'a' : 'span'"
      v-else
      :href="withLink ? user.page : undefined"
      class="user-owner__avatar"
      :tabindex="withLink ? -1 : undefined"
      aria-hidden="true"
    >
      <Avatar
        :user
        :size="56"
        rounded
      />
    </component>
    <component
      :is="isLinked ? 'a' : 'span'"
      :href="isLinked ? user.page : undefined"
      class="user-owner__name"
      :class="{ 'is-linked': isLinked, 'is-deleted': isDeleted }"
    >
      {{ name }}
    </component>
  </div>
</template>

<script setup lang="ts">
import { Avatar, isDeletedUser, type User, type UserReference } from '@datagouv/components-next'
import { RiUserLine } from '@remixicon/vue'

const props = withDefaults(defineProps<{
  user: User | UserReference
  withLink?: boolean
}>(), {
  withLink: true,
})

const { t } = useTranslation()

const isDeleted = computed(() => isDeletedUser(props.user))
const isLinked = computed(() => props.withLink && !isDeleted.value)
const name = computed(() => isDeleted.value ? t('Compte supprimé') : `${props.user.first_name} ${props.user.last_name}`)
</script>

<style scoped>
.user-owner {
  display: flex;
  align-items: center;
  gap: calc(var(--spacing) * 3);
  min-width: 0;
  color: var(--color-gray-title);
  font-family: var(--font-marianne);
}
.user-owner[data-long-name="true"] {
  align-items: flex-start;
}

/* Framed like an organization logo without badges (56 px image, 3 px padding, 1 px border), but round. */
.user-owner__avatar {
  display: block;
  flex: none;
  padding: 3px;
  border: 1px solid var(--color-gray-default);
  border-radius: 9999px;
  line-height: 0;
  background: #fff;
  /* DSFR draws an underline on every link through a background image. */
  background-image: none !important;
  --underline-img: none;
}
.user-owner__avatar :deep(img) {
  border: 0;
  border-radius: 9999px;
}
.user-owner__avatar--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(var(--spacing) * 16);
  height: calc(var(--spacing) * 16);
  color: var(--color-gray-medium);
}

.user-owner__name {
  min-width: 0;
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: 400;
  overflow-wrap: anywhere;
}
.user-owner__name.is-deleted {
  color: var(--color-gray-medium);
}
.user-owner__name.is-linked {
  color: var(--color-gray-title);
  background-image: none;
  --underline-img: none;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.user-owner__name.is-linked:hover,
.user-owner__name.is-linked:active,
.user-owner__name.is-linked:focus-visible,
.user-owner:has(.user-owner__avatar:hover) .user-owner__name.is-linked {
  color: var(--color-new-primary) !important;
}
.user-owner__name.is-linked:focus-visible {
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
  border-radius: 2px;
}
</style>
