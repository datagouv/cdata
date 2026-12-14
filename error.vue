<template>
  <div>
    <!-- Teleport target for Toggletip (rendered by SiteHeader). app.vue
         provides it, but app.vue isn't mounted on the error page, so we must
         provide it here too, before NuxtLayout mounts the header. -->
    <div
      id="tooltips"
      class="datagouv-components h-0"
    />
    <NuxtLayout>
      <div
        v-if="error"
        class="container flex justify-center py-12 md:py-20"
      >
        <ErrorPageContent
          :status-code="statusCode"
          :event-id="eventId"
          :message="errorMessage"
          :stack="error.stack"
        />
      </div>
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
import { lastEventId } from '@sentry/nuxt'
import ErrorPageContent from '~/components/Errors/ErrorPageContent.vue'
import { useErrorContent } from '~/components/Errors/useErrorContent'

const error = useError()

const { locale } = useTranslation()
const me = useMaybeMe()

const statusCode = computed(() => error.value?.statusCode)
const errorMessage = computed(() => error.value?.message)

// Only known in the browser, for an error Sentry captured there. Read after mounting so the
// server render and the hydration agree; a server-side error keeps its message as the code.
const eventId = ref<string>()
onMounted(() => {
  eventId.value = lastEventId()
})

const content = useErrorContent(statusCode, () => !!me.value)

useHeadSafe({
  htmlAttrs: {
    lang: locale,
  },
})
// app.vue is not mounted on error pages: the title says what happened, like other pages.
useSeoMeta({ title: () => content.value.title, robots: 'noindex' })
</script>
