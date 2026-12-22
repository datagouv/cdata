<template>
  <ActivityList :user>
    <template #activity="{ activity, resource }">
      {{ getActivityTranslation(activity) }}{{ ' ' }}
      <slot
        v-if="!activity.extras.token_id"
        :activity
      >
        <template v-if="resource">
          <ActivityResourceName :resource />{{ ' ' }}{{ t('du jeu de données') }}{{ ' ' }}
        </template>
        <AppLink
          :to="activity.related_to_url"
          class="metadata-link"
        >
          {{ activity.related_to }}
        </AppLink>
      </slot>
    </template>
  </ActivityList>
</template>

<script setup lang="ts">
import { useTranslation } from '../../composables/useTranslation'
import { getActivityTranslation } from '../../functions/activities'
import AppLink from '../AppLink.vue'
import ActivityResourceName from './ActivityResourceName.vue'
import ActivityList from './ActivityList.vue'

defineProps<{
  user: string
}>()

const { t } = useTranslation()
</script>
