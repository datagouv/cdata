<template>
  <!-- In a sentence (`inline`), the picture sits on the text like a letter would, centred
       on its lowercase letters, and the name keeps the baseline of the words around it: a
       flex box would centre both on the line instead and drop the name below the text. -->
  <span :class="inline ? '[overflow-wrap:anywhere]' : 'inline-flex items-center space-x-1'">
    <!-- A deleted account has no name left to show and no page left to link to, so it
         gets a neutral mark instead of the identicon generated from its identifier. -->
    <template v-if="isDeleted">
      <span
        class="inline-flex flex-none items-center justify-center rounded-full border border-gray-default text-gray-medium"
        :class="{ 'mr-1 align-middle': inline }"
        :style="{ width: `${size}px`, height: `${size}px` }"
      >
        <RiUserLine
          :size="String(Math.round(size * 0.6))"
          aria-hidden="true"
        />
      </span>
      <!-- Gray rather than red: an account gone is a fact about the past, not a status
           calling for action. -->
      <Badge size="xs">
        {{ t('Compte supprimé') }}
      </Badge>
    </template>
    <template v-else>
      <Avatar
        v-bind="$attrs"
        :user="user"
        :size
        :rounded="true"
        :class="{ 'inline mr-1 align-middle': inline }"
      />
      <!-- In a sentence the name is a link like the others around it, a little heavier
           to stand out as the one who acted. -->
      <component
        :is="withLink ? AppLink : 'span'"
        :to="withLink ? user.page : undefined"
        :class="inline
          ? ['font-medium', { 'metadata-link': withLink }]
          : ['truncate', { 'font-bold': withLink }]"
      >
        {{ user.first_name }}
        {{ user.last_name }}
      </component>
    </template>
  </span>
</template>

<script setup lang="ts">
import { RiUserLine } from '@remixicon/vue'
import { computed } from 'vue'
import { useTranslation } from '../composables/useTranslation'
import { isDeletedUser } from '../functions/users'
import type { User, UserReference } from '../types/users'
import AppLink from './AppLink.vue'
import Badge from './Badge.vue'
import Avatar from './Avatar.vue'

const props = withDefaults(defineProps<{
  user: User | UserReference
  size?: number
  withLink?: boolean
  /** Flowing in a sentence rather than standing on its own, as in an activity. */
  inline?: boolean
}>(), {
  size: 12,
  withLink: true,
  inline: false,
})

const { t } = useTranslation()

const isDeleted = computed(() => isDeletedUser(props.user))
</script>
