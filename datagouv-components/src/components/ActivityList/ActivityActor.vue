<template>
  <AvatarWithName
    v-if="actor.class === 'User'"
    :user="actor"
    :size
    :with-link
    :inline
  />
  <!-- What follows the owner is plain text rather than part of a flex box, so that a
       long key or application name wraps with the sentence it belongs to. -->
  <span v-else-if="actor.class === 'ApiToken' && actor.owner">
    <AvatarWithName
      :user="actor.owner"
      :size
      :with-link
      :inline
      :class="{ 'align-middle': !inline }"
    />{{ ' ' }}<!-- In an activity, how the person acted is a badge: it tells a robot apart
         without a separate "automatic" label. -->
    <!-- Short in a sentence: the name of the key, when it has one, shows on hover. -->
    <Badge
      v-if="inline"
      size="xs"
      class="indent-0"
      :title="actor.name ? tokenLabel : undefined"
    >
      {{ t('via API') }}
    </Badge>
    <span
      v-else
      class="text-gray-medium"
    >
      {{ tokenLabel }}
    </span>
  </span>
  <span v-else-if="actor.class === 'OAuth2Token'">
    <AvatarWithName
      :user="actor.owner"
      :size
      :with-link
      :inline
      :class="{ 'align-middle': !inline }"
    />{{ ' ' }}<Badge
      v-if="inline"
      size="xs"
      class="indent-0"
    >
      {{ t('via {name}', { name: actor.client.name }) }}
    </Badge>
    <span
      v-else
      class="text-gray-medium"
    >{{ t('via {name}', { name: actor.client.name }) }}</span>
  </span>
  <span
    v-else
    :class="inline ? '[overflow-wrap:anywhere]' : 'inline-flex items-center space-x-1'"
  >
    <span
      class="inline-flex flex-none items-center justify-center rounded-full border border-gray-default text-gray-medium"
      :class="{ 'mr-1 align-middle': inline }"
      :style="{ width: `${size}px`, height: `${size}px` }"
    >
      <RiRobot2Line
        :size="String(Math.round(size * 0.6))"
        aria-hidden="true"
      />
    </span>
    <span
      v-if="actor.class === 'ApiToken'"
      :class="inline ? 'font-medium' : 'truncate font-bold'"
    >{{ actor.organization?.name || (actor.owner_type === 'platform' ? t('Plateforme') : t('Organisation')) }}</span>
    <span
      v-else-if="actor.name"
      :class="inline ? 'font-medium' : 'truncate font-bold'"
    >{{ actor.name }}</span>
    <!-- Gray, as a deleted account: an actor gone is a fact about the past. -->
    <Badge
      v-else
      size="xs"
    >
      {{ t('Moissonnage supprimé') }}
    </Badge>
    <template v-if="actor.class === 'ApiToken' || (actor.name && inline)">
      {{ ' ' }}<Badge
        size="xs"
        class="indent-0"
      >
        {{ actor.class === 'ApiToken' ? t('via API') : t('Moissonnage') }}
      </Badge>
    </template>
  </span>
</template>

<script setup lang="ts">
import { RiRobot2Line } from '@remixicon/vue'
import { computed } from 'vue'
import { useTranslation } from '../../composables/useTranslation'
import type { ActivityActor } from '../../types/activity'
import AvatarWithName from '../AvatarWithName.vue'
import Badge from '../Badge.vue'

const props = withDefaults(defineProps<{
  actor: ActivityActor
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

const tokenLabel = computed(() => {
  if (props.actor.class !== 'ApiToken') return ''
  return props.actor.name ? t('via la clé d\'API «\u00A0{name}\u00A0»', { name: props.actor.name }) : t('via une clé d\'API')
})
</script>
