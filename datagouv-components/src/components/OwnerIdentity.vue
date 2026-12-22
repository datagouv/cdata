<template>
  <div class="group/owner flex gap-3 min-w-0 text-gray-title font-marianne">
    <!-- The name and the badges are centred on the image while they are not as tall as it; taller
         (a long name on several lines), they start at the top of the image. The text column
         stretches to the row and centres its content; the image stays at the top.
         The image repeats the link of the name for the pointer only: one stop for the keyboard. -->
    <AppLink
      v-if="to"
      :to
      class="block flex-none self-start leading-0 bg-none"
      data-owner-image
      tabindex="-1"
      aria-hidden="true"
    >
      <slot name="image" />
    </AppLink>
    <span
      v-else
      class="block flex-none self-start leading-0"
      aria-hidden="true"
    >
      <slot name="image" />
    </span>
    <span class="grid content-center justify-items-start gap-1.5 min-w-0">
      <component
        :is="as"
        class="m-0 min-w-0 text-base font-normal font-marianne wrap-anywhere"
      >
        <AppLink
          v-if="to"
          :to
          class="metadata-link group-has-[[data-owner-image]:hover]/owner:text-new-primary"
        >{{ name }}</AppLink>
        <!-- Without a page (a deleted account), the name is all that is left. -->
        <span
          v-else
          class="text-gray-medium"
        >{{ name }}</span>
      </component>
      <!-- Outside the link: the underline of the name does not reach them, and their tooltip
           is not an interactive element inside another one. The tooltip wrappers are inline
           boxes, hence `inline-flex`: otherwise they add a line gap under each badge. -->
      <span
        v-if="$slots.badges"
        class="flex flex-wrap items-center gap-1 min-w-0 *:inline-flex [&>*>span]:inline-flex"
      >
        <slot name="badges" />
      </span>
    </span>
  </div>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import AppLink from './AppLink.vue'

// Producer of the side metadata: framed image, name and badges. OrganizationIdentity and
// UserIdentity fill it.
withDefaults(defineProps<{
  name: string
  to?: RouteLocationRaw
  as?: string
}>(), {
  to: undefined,
  as: 'span',
})
</script>
