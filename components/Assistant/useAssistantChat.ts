import type { Ref } from 'vue'
import { computed, ref, watch } from 'vue'
import './zodJitless'
import { useChat } from '@ai-sdk/vue'
import { DefaultChatTransport, generateId } from 'ai'
import { errorStatusCode } from './useAssistantErrorMessage'
import { messageUsage } from '~/utils/assistant'
import type { AssistantTokenUsage, AssistantUsageState, AssistantVisualization } from '~/utils/assistant'
import { apiAuthOptions } from '~/utils/auth'

export function useAssistantChat(resourceId: Ref<string | null>, visualization: () => AssistantVisualization | null, model: () => string | null) {
  const runtimeConfig = useRuntimeConfig()
  const apiBase = runtimeConfig.public.apiBase as string
  const { locale } = useTranslation()

  // udata stores the conversation under this id: useChat keeps its own after a reset.
  let conversationId = generateId()

  // null until a first turn has finished.
  const lastTurn = ref<AssistantTokenUsage | 'unavailable' | null>(null)
  let requestConversationId: string | null = null

  const chat = useChat({
    // The transport does its own fetch, outside $api: mirror its authentication
    // and lang parameter (plugins/api.ts).
    transport: new DefaultChatTransport({
      api: `${apiBase}/api/1/assistant/chat/?lang=${encodeURIComponent(locale)}`,
      ...apiAuthOptions(runtimeConfig.public.devApiKey as string | undefined),
      prepareSendMessagesRequest({ messages, trigger, messageId }) {
        requestConversationId = conversationId
        // udata holds the history: only the new question goes, with the chart as it is now.
        return {
          body: {
            id: conversationId,
            trigger,
            messageId,
            messages: messages.slice(-1),
            resource_id: resourceId.value,
            visualization: visualization(),
            model: model(),
          },
        }
      },
    }),
    // Also called after an error or a stop(): the usage is then unknown, never partial.
    onFinish({ message, isAbort, isError }) {
      // stop() in newConversation() settles its request after the reset: that turn is not the new conversation's.
      if (requestConversationId !== conversationId) return
      // A refused request cost nothing and its turn is dropped: the counter stays on the previous one.
      if (isError && errorStatusCode(chat.error.value) !== undefined) return
      lastTurn.value = isAbort || isError ? 'unavailable' : messageUsage(message.metadata) ?? 'unavailable'
    },
  })

  const usage = computed<AssistantUsageState>(() => {
    if (lastTurn.value === null) return 'hidden'
    if (chat.status.value === 'submitted' || chat.status.value === 'streaming') return 'pending'
    return lastTurn.value
  })

  // stop() aborts a still-running stream and clearError() drops its error so it
  // cannot be shown on the new, empty history.
  function newConversation() {
    chat.stop()
    chat.messages.value = []
    chat.clearError()
    conversationId = generateId()
    lastTurn.value = null
  }

  // History belongs to the selected resource: without a reset, switching
  // resources would continue the previous conversation with the new resource_id.
  watch(resourceId, newConversation)

  return { ...chat, newConversation, usage }
}
