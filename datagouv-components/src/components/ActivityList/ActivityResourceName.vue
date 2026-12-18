<template>
  <span>
    <AppLink
      v-if="resource.link"
      :to="resource.link"
      class="metadata-link"
    >
      {{ name }}
    </AppLink>
    <!-- A deleted resource keeps its name as plain gray text rather than a link to a
         "file not found", as GitHub shows a deleted branch. Deleted by a later activity,
         it says so in words rather than in a badge, which here mark who acted
         ("Moissonnage", "via API"), not the state of an object. A resource the activity
         itself deletes needs no words: the sentence or the row already says so. -->
    <span
      v-else
      :class="{ 'text-gray-medium': resource.deleted || resource.deletedLater || !resource.title }"
      :title="resource.title ? undefined : resource.id"
    >{{ name }}</span>
    <template v-if="resource.deletedLater">
      {{ ' ' }}<span class="text-gray-medium">{{ t('(supprimée depuis)') }}</span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslation } from '../../composables/useTranslation'
import AppLink from '../AppLink.vue'

const props = defineProps<{
  resource: {
    /** Shown on hover when there is no title to name the resource by. */
    id?: string
    /** Only the activities recorded since the backend stores it carry one. */
    title: string | null
    link: string | null
    /** Deleted by the activity itself. */
    deleted?: boolean
    /** Deleted by a later activity. */
    deletedLater?: boolean
  }
}>()

const { t } = useTranslation()

// An identifier means nothing to a reader: the old activities, recorded before the
// title was, read "la ressource sans titre", in gray, the identifier one hover away.
const name = computed(() => props.resource.title || t('sans titre'))
</script>
