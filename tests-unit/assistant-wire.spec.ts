// @vitest-environment happy-dom
// Pins the real wire contract of useAssistantChat without stubbing it: @ai-sdk/vue's
// useChat is mocked to capture its init, and the transport built by the composable is
// exercised directly (api URL, authentication, prepared request body).
import { flushPromises } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useChat } from '@ai-sdk/vue'
import { useAssistantChat } from '~/components/Assistant/useAssistantChat'
import { useAssistantModels } from '~/components/Assistant/useAssistantModels'

vi.mock('@ai-sdk/vue', () => ({
  useChat: vi.fn(() => ({ messages: ref([]), status: ref('ready'), error: ref(undefined), stop: vi.fn(), clearError: vi.fn(), sendMessage: vi.fn() })),
}))

const MESSAGES = [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Bonjour' }] }]

type TransportInit = {
  api: string
  credentials: RequestCredentials | undefined
  headers: Record<string, string> | undefined
  prepareSendMessagesRequest: (options: { messages: unknown[], id: string, trigger: 'submit-message', messageId: string | undefined }) => Promise<{ body: unknown }> | { body: unknown }
}

type ChatInit = {
  onFinish: (event: { message: { metadata?: unknown }, isAbort?: boolean, isError?: boolean }) => void
}

function capturedInit() {
  return vi.mocked(useChat).mock.calls[0]![0] as unknown as ChatInit
}

const USAGE = { inputTokens: 900, outputTokens: 100 }
// The metadata of udata's end-of-turn chunk: pydantic-ai's own key next to the usage.
const finished = { message: { metadata: { pydantic_ai: { timestamp: '2026-11-27T09:00:00Z' }, usage: USAGE } }, isAbort: false, isError: false }

function capturedTransport() {
  expect(useChat).toHaveBeenCalledOnce()
  const init = vi.mocked(useChat).mock.calls[0]![0] as unknown as { transport: TransportInit }
  return init.transport
}

describe('useAssistantChat wire contract', () => {
  beforeEach(() => {
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: {
        apiBase: 'https://api.example',
      },
    }))
    vi.stubGlobal('useTranslation', () => ({ locale: 'fr' }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('targets the assistant chat endpoint with credentials included', () => {
    useAssistantChat(ref(null), () => null, () => null)
    const transport = capturedTransport()

    expect(transport.api).toBe('https://api.example/api/1/assistant/chat/?lang=fr')
    expect(transport.credentials).toBe('include')
    expect(transport.headers).toEqual({})
  })

  it('sends the current locale as the lang query parameter', () => {
    vi.stubGlobal('useTranslation', () => ({ locale: 'en' }))

    useAssistantChat(ref(null), () => null, () => null)

    expect(capturedTransport().api).toBe('https://api.example/api/1/assistant/chat/?lang=en')
  })

  it('authenticates with the dev API key instead of the session cookie when configured', () => {
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: {
        apiBase: 'https://api.example',
        devApiKey: 'a-dev-key',
      },
    }))

    useAssistantChat(ref(null), () => null, () => null)
    const transport = capturedTransport()

    expect(transport.headers).toEqual({ 'X-API-KEY': 'a-dev-key' })
    expect(transport.credentials).toBeUndefined()
  })

  it('starts a new conversation by stopping the stream and clearing the history and the error', () => {
    const chat = useAssistantChat(ref('resource-1'), () => null, () => null)

    chat.messages.value = [...MESSAGES] as typeof chat.messages.value
    chat.newConversation()

    expect(chat.messages.value).toEqual([])
    expect(chat.stop).toHaveBeenCalled()
    expect(chat.clearError).toHaveBeenCalled()
  })

  it('clears the message history when the selected resource changes', async () => {
    const resourceId = ref<string | null>('resource-1')
    const chat = useAssistantChat(resourceId, () => null, () => null)

    chat.messages.value = [...MESSAGES] as typeof chat.messages.value
    resourceId.value = 'resource-2'
    await nextTick()

    expect(chat.messages.value).toEqual([])
    expect(chat.stop).toHaveBeenCalled()
    expect(chat.clearError).toHaveBeenCalled()
  })

  it('sends the selected resource_id, or null without one', async () => {
    const resourceId = ref<string | null>('f47ac10b-58cc-4372-a567-0e02b2c3d479')
    useAssistantChat(resourceId, () => null, () => null)
    const transport = capturedTransport()

    const withResource = await transport.prepareSendMessagesRequest({ messages: MESSAGES, id: 'chat-1', trigger: 'submit-message' as const, messageId: undefined })
    // Protocol fields (id/trigger/messageId) are required by the backend's
    // VercelAIAdapter (SubmitMessage discriminated union) and must not be dropped.
    expect(withResource.body).toEqual({ id: expect.any(String), trigger: 'submit-message', messageId: undefined, messages: MESSAGES, resource_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', visualization: null, model: null })

    resourceId.value = null
    const withoutResource = await transport.prepareSendMessagesRequest({ messages: MESSAGES, id: 'chat-1', trigger: 'submit-message' as const, messageId: undefined })
    expect(withoutResource.body).toEqual({ id: expect.any(String), trigger: 'submit-message', messageId: undefined, messages: MESSAGES, resource_id: null, visualization: null, model: null })
  })

  it('sends only the new question: udata holds the history', async () => {
    useAssistantChat(ref(null), () => null, () => null)
    const answer = { id: '2', role: 'assistant', parts: [{ type: 'text', text: 'Salut' }] }
    const question = { id: '3', role: 'user', parts: [{ type: 'text', text: 'Et ensuite ?' }] }

    const { body } = await capturedTransport().prepareSendMessagesRequest({ messages: [...MESSAGES, answer, question], id: 'chat-1', trigger: 'submit-message' as const, messageId: undefined })

    expect(body).toMatchObject({ messages: [question] })
  })

  it('keeps the conversation id across questions and renews it with a new conversation', async () => {
    const chat = useAssistantChat(ref(null), () => null, () => null)
    const transport = capturedTransport()
    const sentId = async () => ((await transport.prepareSendMessagesRequest({ messages: MESSAGES, id: 'chat-1', trigger: 'submit-message' as const, messageId: undefined })).body as { id: string }).id

    const first = await sentId()
    expect(await sentId()).toBe(first)
    chat.newConversation()
    expect(await sentId()).not.toBe(first)
  })

  it('sends the current visualization read at send time', async () => {
    let visualization: unknown = { title: 'A' }
    useAssistantChat(ref('r1'), () => visualization as never, () => null)
    const transport = capturedTransport()
    const send = () => transport.prepareSendMessagesRequest({ messages: MESSAGES, id: 'c', trigger: 'submit-message' as const, messageId: undefined })

    expect((await send()).body).toMatchObject({ resource_id: 'r1', visualization: { title: 'A' } })
    visualization = { title: 'B' }
    expect((await send()).body).toMatchObject({ visualization: { title: 'B' } })
  })

  it('sends the model the panel offers, read at send time', async () => {
    let model: string | null = null
    useAssistantChat(ref(null), () => null, () => model)
    const transport = capturedTransport()
    const send = () => transport.prepareSendMessagesRequest({ messages: MESSAGES, id: 'c', trigger: 'submit-message' as const, messageId: undefined })

    expect((await send()).body).toMatchObject({ model: null })
    model = 'mistral-medium-3-5'
    expect((await send()).body).toMatchObject({ model: 'mistral-medium-3-5' })
  })

  describe('usage', () => {
    const refusal = () => Object.assign(new Error('{"message": "Modèle inconnu."}'), { statusCode: 400 })

    const sendQuestion = () => capturedTransport().prepareSendMessagesRequest({ messages: MESSAGES, id: 'c', trigger: 'submit-message', messageId: undefined })

    // As the SDK does: the status settles before onFinish runs.
    function finishTurn(chat: ReturnType<typeof useAssistantChat>, event: Parameters<ChatInit['onFinish']>[0], status = 'ready', error?: Error) {
      chat.status.value = status as typeof chat.status.value
      chat.error.value = error
      capturedInit().onFinish(event)
    }

    async function answeredChat() {
      const chat = useAssistantChat(ref(null), () => null, () => null)
      await sendQuestion()
      chat.status.value = 'streaming'
      finishTurn(chat, finished)
      return chat
    }

    it('stays hidden until a first question has finished', () => {
      const chat = useAssistantChat(ref(null), () => null, () => null)
      expect(chat.usage.value).toBe('hidden')

      chat.status.value = 'submitted'
      expect(chat.usage.value).toBe('hidden')

      chat.status.value = 'streaming'
      expect(chat.usage.value).toBe('hidden')
    })

    it('shows the usage of the finished turn', async () => {
      expect((await answeredChat()).usage.value).toEqual(USAGE)
    })

    it.each(['submitted', 'streaming'])('is pending while the next question is %s', async (status) => {
      const chat = await answeredChat()

      chat.status.value = status as typeof chat.status.value

      expect(chat.usage.value).toBe('pending')
    })

    it.each([
      ['an error of the stream', { message: { metadata: { usage: USAGE } }, isError: true }, 'error', new Error('Le modèle ne répond pas.')],
      ['an abort', { message: { metadata: { usage: USAGE } }, isAbort: true }, 'ready', undefined],
      ['a reply without usage', { message: { metadata: { pydantic_ai: {}, usage: null } }, isAbort: false, isError: false }, 'ready', undefined],
    ])('marks the usage unavailable after %s', async (_name, event, status, error) => {
      const chat = await answeredChat()
      chat.status.value = 'streaming'

      finishTurn(chat, event, status, error)

      expect(chat.usage.value).toBe('unavailable')
    })

    it.each([
      ['an error of the stream', { message: { metadata: undefined }, isError: true }, 'error', new Error('Le modèle ne répond pas.')],
      ['an abort', { message: { metadata: undefined }, isAbort: true }, 'ready', undefined],
    ])('turns unavailable when the very first question ends with %s', async (_name, event, status, error) => {
      const chat = useAssistantChat(ref(null), () => null, () => null)
      await sendQuestion()
      chat.status.value = 'streaming'
      expect(chat.usage.value).toBe('hidden')

      finishTurn(chat, event, status, error)

      expect(chat.usage.value).toBe('unavailable')
    })

    it('ignores the abort that settles after the conversation was renewed', async () => {
      const chat = await answeredChat()
      chat.status.value = 'streaming'

      chat.newConversation()
      finishTurn(chat, { message: { metadata: undefined }, isAbort: true })

      expect(chat.usage.value).toBe('hidden')
    })

    it('stays hidden when udata refuses the very first request', async () => {
      const chat = useAssistantChat(ref(null), () => null, () => null)
      await sendQuestion()
      chat.status.value = 'submitted'

      finishTurn(chat, { message: { metadata: undefined }, isError: true }, 'error', refusal())

      expect(chat.usage.value).toBe('hidden')
    })

    it('keeps the usage of the previous turn when udata refuses the request', async () => {
      const chat = await answeredChat()
      chat.status.value = 'submitted'

      finishTurn(chat, { message: { metadata: undefined }, isError: true }, 'error', refusal())

      expect(chat.usage.value).toEqual(USAGE)
    })

    it('hides again when the conversation is renewed', async () => {
      const chat = await answeredChat()

      chat.newConversation()

      expect(chat.usage.value).toBe('hidden')
    })
  })
})

describe('useAssistantModels', () => {
  const MODELS = [
    { id: 'gpt-oss-120b', label: 'GPT-OSS-120B' },
    { id: 'mistral-medium-3-5', label: 'Mistral Medium 3.5' },
  ]

  beforeEach(() => {
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBase: 'https://api.example' } }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('loads the models with the chat\'s authentication', async () => {
    const fetchMock = vi.fn().mockResolvedValue(MODELS)
    vi.stubGlobal('$fetch', fetchMock)

    const { models } = useAssistantModels()

    expect(fetchMock).toHaveBeenCalledWith('https://api.example/api/1/assistant/models/', { headers: {}, credentials: 'include' })
    expect(models.value).toEqual([])
    await flushPromises()
    expect(models.value).toEqual(MODELS)
  })

  it('has no models when the list cannot be loaded', async () => {
    vi.stubGlobal('$fetch', vi.fn().mockRejectedValue(new Error('503')))

    const { models } = useAssistantModels()
    await flushPromises()

    expect(models.value).toEqual([])
  })

  it('reloads the list on demand', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(MODELS).mockResolvedValueOnce([MODELS[0]])
    vi.stubGlobal('$fetch', fetchMock)
    const { models, reload } = useAssistantModels()
    await flushPromises()

    await reload()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(models.value).toEqual([MODELS[0]])
  })

  it('keeps the current list when a reload fails', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(MODELS).mockRejectedValueOnce(new Error('503'))
    vi.stubGlobal('$fetch', fetchMock)
    const { models, reload } = useAssistantModels()
    await flushPromises()

    await reload()

    expect(models.value).toEqual(MODELS)
  })

  it('drops malformed entries', async () => {
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue([MODELS[0], { id: 1 }, null]))

    const { models } = useAssistantModels()
    await flushPromises()

    expect(models.value).toEqual([MODELS[0]])
  })
})
