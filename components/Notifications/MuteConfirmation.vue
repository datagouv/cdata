<template>
  <!-- Nothing left to stop: a message, which the link at its end closes -->
  <SimpleBanner
    v-if="key && nothingToStop"
    type="neutral"
  >
    {{ question }}
    <button
      type="button"
      class="banner-link"
      @click="dismiss"
    >
      {{ t('Fermer') }}
    </button>
  </SimpleBanner>
  <BannerAction
    v-else-if="key"
    type="neutral"
    :title="question"
  >
    <!-- Disabled while saving: the request is already sent, keeping the settings could not undo it -->
    <button
      type="button"
      class="banner-link"
      :disabled="saving"
      @click="dismiss"
    >
      {{ t('Garder mes réglages') }}
    </button>
    <template #button>
      <BrandedButton
        :loading="saving"
        @click="confirm"
      >
        {{ t('Confirmer') }}
      </BrandedButton>
    </template>
  </BannerAction>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, SimpleBanner, toast } from '@datagouv/components-next'
import type { NotificationResolved, NotificationRuleKey, NotificationScope } from '~/types/notifications'

// The ways out a mail offers land here rather than acting on their own: a mail scanner
// opening the link must not unsubscribe anyone. The query is the key of the rule to
// write, the same as the menu of the notification in the bell writes.

const { t } = useTranslation()
const route = useRoute()
const router = useRouter()
const { mute, resolveFollows } = useNotificationSettings()
const { eventLabel, knownEvent, subjectPhrase, mutedMessage } = useNotificationLabels()

// What the link asks to stop, before udata says whether it names anything. A type is
// checked here, as no call is made for it alone; a subject is udata's to recognize.
const asked = computed<NotificationRuleKey | null>(() => {
  const scope = typeof route.query.scope === 'string' ? route.query.scope : null
  const name = typeof route.query.event === 'string' ? route.query.event : null
  const event = name === null ? null : knownEvent(name)
  if (name !== null && event === null) return null
  if (!scope) return event ? { scope: null, event } : null
  const [className, id] = scope.split(':')
  if (!className || !id) return null
  return { scope: { class: className as NotificationScope['class'], id }, event }
})

// The subject is read back from udata rather than from the link, which must not be able
// to make the page say anything: an unknown or forged one gets no banner, and no error
// either, a thread deleted since the mail being the common case. Asked with the scope as
// a query value, never in a path.
const resolved = ref<NotificationResolved | null>(null)
async function readSubject(asked: NotificationRuleKey | null) {
  resolved.value = null
  if (!asked?.scope) return
  try {
    [resolved.value] = await resolveFollows([asked.scope], asked.event, { quiet: true })
  }
  catch {
    // Unknown to udata: nothing to confirm.
  }
}
onMounted(() => {
  watch(asked, readSubject, { immediate: true })
})

// A subject is only asked about once udata recognized it.
const key = computed<NotificationRuleKey | null>(() => asked.value?.scope && !resolved.value ? null : asked.value)

// Nothing left to stop: the link was confirmed before, or nothing brings these
// notifications any more.
const nothingToStop = computed(() => resolved.value !== null && !resolved.value.heard)

const question = computed(() => {
  const scope = key.value?.scope
  if (!scope) return t('Ne plus recevoir : {type} ?', { type: eventLabel(key.value!.event!) })
  const subject = subjectPhrase(scope.class, resolved.value?.subject?.title)
  if (scope.class === 'Discussion') {
    if (nothingToStop.value) return t('Vous ne suivez déjà plus {subject}.', { subject })
    return t('Ne plus suivre {subject} ?', { subject })
  }
  if (nothingToStop.value) return t('Vous ne recevez déjà rien sur {subject}.', { subject })
  return t('Ne plus rien recevoir sur {subject} ?', { subject })
})

function dismiss() {
  return router.replace({ query: {} })
}

const saving = ref(false)
async function confirm() {
  saving.value = true
  try {
    await mute(key.value!)
    toast.success(mutedMessage(key.value!, resolved.value?.subject?.title))
    await dismiss()
  }
  finally {
    saving.value = false
  }
}
</script>
