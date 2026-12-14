<template>
  <!-- Sizes and spacing of the site: page title in text-2xl like the other pages (login,
       register…), illustration at the height of the empty states (h-20), 24px between blocks. -->
  <div class="flex flex-col items-center text-center max-w-xl w-full gap-6">
    <img
      :src="content.image"
      alt=""
      class="h-20 w-auto"
    >

    <div>
      <h1 class="text-2xl font-extrabold text-gray-title mb-1">
        {{ content.title }}
      </h1>
      <p
        v-if="statusCode"
        class="text-sm text-gray-medium mb-0"
      >
        {{ t('Erreur {code}', { code: statusCode }) }}
      </p>
      <p class="text-gray-title mt-4 mb-0">
        {{ content.description }}
        <template v-if="showCode">
          {{ t('Si vous nous écrivez, indiquez le code erreur ci-dessous.') }}
        </template>
      </p>
    </div>

    <DescriptionList
      v-if="showCode && errorCode"
      single-column
      class="w-full"
    >
      <div>
        <DescriptionListTerm>{{ t('Code erreur') }}</DescriptionListTerm>
        <DescriptionListDetails>
          <TechnicalValue
            :value="errorCode"
            :description="t('le code erreur')"
            class="mx-auto"
          />
          <pre
            v-if="stack"
            class="mt-2 mb-0 text-left font-mono text-technical overflow-x-auto"
          >{{ stack }}</pre>
        </DescriptionListDetails>
      </div>
    </DescriptionList>

    <div
      v-if="content.actions.length"
      class="flex flex-wrap justify-center gap-4"
    >
      <template
        v-for="(action, index) in content.actions"
        :key="action"
      >
        <BrandedButton
          v-if="action === 'retry'"
          :color="index === 0 ? 'primary' : 'secondary'"
          @click="retry"
        >
          {{ t('Réessayer') }}
        </BrandedButton>
        <BrandedButton
          v-else
          :href="hrefs[action]"
          :color="index === 0 ? 'primary' : 'secondary'"
        >
          {{ labels[action] }}
        </BrandedButton>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BrandedButton, DescriptionList, DescriptionListDetails, DescriptionListTerm, TechnicalValue } from '@datagouv/components-next'
import type { RouteLocationRaw } from 'vue-router'
import { useErrorContent, type ErrorAction } from '~/components/Errors/useErrorContent'

const props = defineProps<{
  statusCode?: number
  // Sentry event id: short, complete, and the support finds the error with it.
  eventId?: string
  // Error message, shown as the code when there is no Sentry event id.
  message?: string
  stack?: string
  // Forces the logged-in state (/design/errors shows both 403); defaults to the current user.
  loggedIn?: boolean
}>()

type LinkAction = Exclude<ErrorAction, 'retry'>

const { t } = useTranslation()
const me = useMaybeMe()
const route = useRoute()

const content = useErrorContent(() => props.statusCode, () => props.loggedIn ?? !!me.value)

const errorCode = computed(() => props.eventId || props.message)
// The text asks for the code only when there is one to copy.
const showCode = computed(() => content.value.showCode && !!errorCode.value)

const labels: Record<LinkAction, string> = {
  login: t('Se connecter'),
  support: t('Nous écrire'),
  home: t('Page d’accueil'),
}

const hrefs = computed<Record<LinkAction, RouteLocationRaw>>(() => ({
  // Without the hash: the server never sees it, keeping it would break the hydration.
  login: { path: '/login', query: { next: route.fullPath.split('#')[0] } },
  support: '/support',
  home: '/',
}))

function retry() {
  window.location.reload()
}
</script>
