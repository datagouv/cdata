import type { Ref } from 'vue'
import { computed, ref, watch } from 'vue'
import { useTimeoutFn } from '@vueuse/core'
import './zodJitless'
import { useChat } from '@ai-sdk/vue'
import { DefaultChatTransport, generateId } from 'ai'
import { messageUsage } from '~/utils/assistant'
import type { AssistantTokenUsage, AssistantUsageState, AssistantVisualization } from '~/utils/assistant'
import { apiAuthOptions } from '~/utils/auth'
import { errorStatusCode, retryAfterSeconds } from './useAssistantErrorMessage'

export function useAssistantChat(resourceId: Ref<string | null>, visualization: () => AssistantVisualization | null, model: () => string | null) {
  const runtimeConfig = useRuntimeConfig()
  const apiBase = runtimeConfig.public.apiBase as string
  const { locale } = useTranslation()

  // udata stores the conversation under this id: useChat keeps its own after a reset.
  let conversationId = generateId()

  // null until a first turn has finished.
  const conversationUsage = ref<AssistantTokenUsage | 'unavailable' | null>(null)
  let requestConversationId: string | null = null

  const limitDelay = ref(0)
  // At the reset its message would lie; sending was blocked meanwhile, so the error is still that 429.
  const { isPending: dailyLimitReached, start: holdUntilLimitResets } = useTimeoutFn(() => chat.clearError(), limitDelay, { immediate: false })

  const chat = useChat({
    // The transport does its own fetch, outside $api: mirror its authentication
    // and lang parameter (plugins/api.ts).
    transport: new DefaultChatTransport({
      api: `${apiBase}/api/1/assistant/chat/?lang=${encodeURIComponent(locale)}`,
      ...apiAuthOptions(runtimeConfig.public.devApiKey as string | undefined),
      prepareSendMessagesRequest({ messages, trigger, messageId }) {
        requestConversationId = conversationId
        // udata holds the history: only the new question goes, with the chart as it is now.
        // Its metadata (the sending time) is for this screen only.
        return {
          body: {
            id: conversationId,
            trigger,
            messageId,
            messages: messages.slice(-1).map(({ metadata: _metadata, ...message }) => message),
            resource_id: resourceId.value,
            visualization: visualization(),
            model: model(),
          },
        }
      },
    }),
    onError(error) {
      const seconds = errorStatusCode(error) === 429 ? retryAfterSeconds(error) : undefined
      if (seconds === undefined) return
      limitDelay.value = seconds * 1000
      holdUntilLimitResets()
    },
    onFinish({ message, isAbort, isError }) {
      // stop() in newConversation() settles its request after the reset: that turn is not the new conversation's.
      if (requestConversationId !== conversationId) return
      // udata sends the conversation's total only at the end of a complete turn: until then, the previous one stays.
      if (isAbort || isError) return
      conversationUsage.value = messageUsage(message.metadata) ?? 'unavailable'
    },
  })

  const usage = computed<AssistantUsageState>(() => {
    if (conversationUsage.value === null) return 'hidden'
    if (chat.status.value === 'submitted' || chat.status.value === 'streaming') return 'pending'
    return conversationUsage.value
  })

  // stop() aborts a still-running stream and clearError() drops its error so it
  // cannot be shown on the new, empty history.
  function newConversation() {
    chat.stop()
    chat.messages.value = []
    // The daily limit is per user, not per conversation: its message stays while it holds.
    if (!dailyLimitReached.value) chat.clearError()
    conversationId = generateId()
    conversationUsage.value = null
  }

  // History belongs to the selected resource: without a reset, switching
  // resources would continue the previous conversation with the new resource_id.
  watch(resourceId, newConversation)

  return { ...chat, dailyLimitReached, newConversation, usage }
}
