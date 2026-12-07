<template>
  <div
    class="group/owner flex gap-3 min-w-0 text-gray-title font-marianne"
    :class="name.length > 64 ? 'items-start' : 'items-center'"
  >
    <!-- The name and the badges are centred on the image; a long name, on several lines, starts at
         the top of the image instead.
         The image repeats the link of the name for the pointer only: one stop for the keyboard. -->
    <CdataLink
      v-if="href"
      :to="href"
      class="block flex-none leading-0 bg-none"
      data-owner-image
      tabindex="-1"
      aria-hidden="true"
    >
      <slot name="image" />
    </CdataLink>
    <span
      v-else
      class="block flex-none leading-0"
      aria-hidden="true"
    >
      <slot name="image" />
    </span>
    <span class="grid justify-items-start gap-1.5 min-w-0">
      <component
        :is="as"
        class="m-0 min-w-0 text-base font-normal font-marianne wrap-anywhere"
      >
        <CdataLink
          v-if="href"
          :to="href"
          class="metadata-link group-has-[[data-owner-image]:hover]/owner:text-new-primary"
        >{{ name }}</CdataLink>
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
import CdataLink from './CdataLink.vue'

// Producer of the side metadata: framed image, name and badges. OrganizationIdentity and
// UserIdentity fill it.
withDefaults(defineProps<{
  name: string
  href?: string
  as?: string
}>(), {
  href: undefined,
  as: 'span',
})
</script>
