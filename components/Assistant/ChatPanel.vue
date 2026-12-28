<template>
  <section class="flex min-h-0 flex-1 flex-col space-y-4">
    <div
      v-if="!messages.length"
      class="flex min-h-0 flex-1 flex-col overflow-y-auto"
      data-testid="assistant-empty-state"
    >
      <!-- The animation plays once, in under 5 s (RGAA 13.8); the media source keeps it from even downloading under reduced motion. -->
      <picture
        class="mb-3 block size-20 shrink-0 max-sm:size-16"
        aria-hidden="true"
      >
        <source
          media="(prefers-reduced-motion: reduce)"
          :srcset="ASSISTANT_LOGO"
        >
        <img
          :src="ASSISTANT_SIGNATURE"
          alt=""
          width="80"
          height="80"
          class="size-full object-contain mix-blend-multiply"
        >
      </picture>
      <h3 class="m-0 text-[15px] font-semibold leading-snug text-new-gray-dark">
        {{ waiting ? $t('Assistant d’exploration de données') : $t('Assistant de visualisation') }}
      </h3>
      <p
        :id="waiting ? 'assistant-waiting' : undefined"
        class="m-0 mt-1 text-[13px] leading-5 text-new-gray-medium"
      >
        {{ waiting ? $t('Chargez une ressource pour permettre à l’assistant de comprendre sa structure.') : $t('Décrivez le graphique souhaité ou posez une question sur ces données.') }}
      </p>
      <ul
        v-if="!waiting"
        class="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0"
      >
        <li
          v-for="suggestion in suggestions"
          :key="suggestion"
          class="max-w-full p-0"
        >
          <Tag
            wrap
            data-testid="assistant-suggestion"
            @click="applySuggestion(suggestion)"
          >
            {{ suggestion }}
          </Tag>
        </li>
      </ul>
    </div>

    <div
      v-if="messages.length"
      class="flex shrink-0 justify-end"
    >
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-new-gray-medium hover:bg-gray-some hover:text-new-gray-dark"
        data-testid="assistant-new-conversation"
        @click="startNewConversation"
      >
        <RiAddLine
          class="size-3.5"
          aria-hidden="true"
        />
        {{ $t('Nouvelle conversation') }}
      </button>
    </div>

    <!-- The conversation keeps its own scroll at the bottom (scrollMessagesToBottom). The browser's
         scroll anchoring would also move it: Firefox anchors a scrolled conversation on the text below
         a block being opened, so the block clicked moves up out of sight as it unfolds. -->
    <div
      v-if="messages.length"
      ref="messagesContainerRef"
      role="log"
      aria-live="polite"
      class="flex-1 min-h-0 overflow-y-auto space-y-4 [overflow-anchor:none]"
      @scroll="onMessagesScroll"
    >
      <article
        v-for="message in messages"
        :key="message.id"
        :data-message-role="message.role"
        :class="message.role === 'user'
          ? 'group ml-auto flex max-w-[88%] flex-col items-end'
          : undefined"
      >
        <template v-if="message.role === 'user'">
          <div
            :id="questionId(message)"
            class="whitespace-pre-wrap rounded-md bg-gray-lower px-3 py-2 text-sm"
          >
            {{ userMessageText(message.parts) }}
          </div>
          <div
            class="flex h-7 items-center justify-end gap-0.5 pointer-coarse:gap-3 opacity-0 transition-opacity motion-reduce:transition-none group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
            aria-live="off"
          >
            <FormattedDate
              v-if="messageCreatedAt(message.metadata)"
              :date="messageCreatedAt(message.metadata)"
              :options="{ dateStyle: sentToday(messageCreatedAt(message.metadata)!) ? undefined : 'short', timeStyle: 'short' }"
              class="mr-1 text-[11px] tabular-nums text-new-gray-medium"
            />
            <CopyButton
              :text="userMessageText(message.parts)"
              :label="$t('Copier la question')"
              :copied-label="$t('Question copiée')"
              :aria-describedby="questionId(message)"
              variant="icon"
              size="2xs"
              tooltip-placement="bottom-end"
            />
            <Tooltip
              v-if="canEdit(message)"
              as="span"
              placement="bottom-end"
            >
              <BrandedButton
                color="tertiary"
                size="2xs"
                icon-only
                :icon="RiEditLine"
                :aria-label="$t('Modifier la question')"
                @click="startEdit(message)"
              />
              <template #tooltip>
                {{ $t('Modifier la question') }}
              </template>
            </Tooltip>
          </div>
        </template>
        <template v-else>
          <div
            v-if="hasTurnBlocks(message)"
            class="mb-2 space-y-0.5"
            data-testid="assistant-turn-blocks"
          >
            <AssistantTimeline
              v-if="liveTimelineOf(message)"
              :timeline="liveTimelineOf(message)!"
            />
            <ReasoningBlock
              v-else-if="messageDisplay(message).reasoning.length"
              :sentences="messageDisplay(message).reasoning"
            />
            <ToolsBlock
              v-if="messageDisplay(message).traces.length"
              :traces="messageDisplay(message).traces"
              :running="message === liveMessage && messageDisplay(message).toolsRunning"
            />
          </div>
          <div
            v-if="messageDisplay(message).texts.length"
            :id="answerId(message)"
          >
            <MarkdownViewer
              v-for="(text, index) in messageDisplay(message).texts"
              :key="index"
              :content="text"
              :id-prefix="`${message.id}-${index}`"
              :streaming="message === liveMessage"
              generated
              class="not-last:mb-2"
              data-testid="assistant-text"
            />
          </div>
          <div
            v-if="message !== liveMessage && messageDisplay(message).copied"
            class="mt-2 flex pb-1 pl-1"
            aria-live="off"
          >
            <CopyButton
              :text="messageDisplay(message).copied!.text"
              :html="messageDisplay(message).copied!.html"
              :label="$t('Copier la réponse')"
              :copied-label="$t('Réponse copiée')"
              :aria-describedby="messageDisplay(message).texts.length ? answerId(message) : undefined"
              variant="icon"
              tooltip-placement="bottom-start"
            />
          </div>
        </template>
      </article>
      <!-- Before the SDK creates the assistant message (status submitted). -->
      <AssistantTimeline
        v-if="liveTimeline && !liveMessage"
        :timeline="liveTimeline"
      />
    </div>

    <p
      v-if="errorMessage"
      :id="errorId"
      role="alert"
      class="text-sm text-new-error m-0"
    >
      {{ errorMessage }}
      <button
        v-if="conversationClosed"
        type="button"
        class="ml-1 underline hover:no-underline"
        @click="restartConversation"
      >
        {{ $t('Commencer une nouvelle conversation') }}
      </button>
    </p>

    <!-- A textarea does not submit on Enter: handleEnter does. -->
    <form
      class="mt-auto shrink-0"
      @submit.prevent="submit"
    >
      <div
        class="rounded-md border border-gray-default bg-white transition-[border-color,box-shadow] focus-within:border-new-primary focus-within:shadow-[0_0_0_2px_var(--color-blue-light)]"
      >
        <div
          v-if="resource"
          role="group"
          :aria-label="$t('Contexte utilisé par l’assistant')"
          class="border-b border-gray-default px-2 pt-1.5 pb-2"
        >
          <p
            class="m-0 text-[11px] leading-5 text-new-gray-medium"
            aria-hidden="true"
          >
            {{ $t('Contexte utilisé par l’assistant') }}
          </p>
          <ul class="m-0 mt-1 flex min-w-0 list-none flex-wrap gap-1.5 p-0">
            <li class="min-w-0 max-w-full">
              <Tag
                :icon="RiTableLine"
                :title="resource.title"
              >
                <span class="flex min-w-0 gap-1.5">
                  <span class="truncate">{{ resource.title }}</span>
                  <span
                    v-if="resource.format"
                    class="shrink-0 uppercase"
                  ><span class="sr-only">{{ $t('format') }} </span>{{ resource.format }}</span>
                </span>
              </Tag>
            </li>
            <li
              v-if="visualization"
              class="shrink-0"
            >
              <Tag :icon="RiFocus3Line">
                {{ $t('Visualisation en cours') }}
              </Tag>
            </li>
          </ul>
        </div>
        <div
          v-if="editedQuestion"
          class="flex items-start gap-2 border-b border-gray-default px-2 py-1.5"
          data-testid="assistant-edit-banner"
        >
          <RiEditLine
            class="mt-0.5 size-4 shrink-0 text-new-primary"
            aria-hidden="true"
          />
          <p
            :id="editBannerId"
            class="m-0 mr-auto text-[11px] leading-5 text-new-gray-medium"
          >
            {{ $t('Modification de la question') }}
            <template v-if="replacedVisualization">
              <br>{{ replacedVisualization === 'indicator' ? $t('L’indicateur garde les modifications de la réponse précédente.') : $t('Le graphique garde les modifications de la réponse précédente.') }}
            </template>
          </p>
          <button
            type="button"
            class="shrink-0 rounded-md px-1.5 text-[11px] leading-5 text-new-gray-dark underline hover:no-underline"
            :aria-describedby="editBannerId"
            @click="cancelEdit"
          >
            {{ $t('Annuler') }}
          </button>
        </div>
        <div class="flex h-28 flex-col px-2 py-2">
          <textarea
            id="assistant-input"
            ref="textareaRef"
            v-model="input"
            rows="3"
            :maxlength="MAX_INPUT_LENGTH"
            class="min-h-0 w-full flex-1 resize-none border-0 bg-transparent text-[11px] leading-5 text-new-gray-dark outline-none placeholder:text-gray-medium"
            :aria-label="$t('Votre demande')"
            :aria-describedby="inputDescription"
            :disabled="composerDisabled"
            :placeholder="$t('Décrivez le graphique souhaité…')"
            @keydown.enter="handleEnter"
          />
          <footer class="flex items-center gap-2">
            <div class="mr-auto flex min-w-0 items-center gap-1">
              <!-- Read with the field it describes. -->
              <span
                v-if="input.length >= COUNTER_THRESHOLD"
                :id="counterId"
                data-testid="assistant-input-counter"
                class="mr-1 text-[11px] tabular-nums"
                :class="input.length >= MAX_INPUT_LENGTH ? 'text-new-error' : 'text-new-gray-medium'"
              >{{ input.length.toLocaleString(locale) }} / {{ MAX_INPUT_LENGTH.toLocaleString(locale) }}<span class="sr-only"> {{ $t('caractères') }}</span></span>
              <TokenUsage
                v-if="usage !== 'hidden'"
                :usage
              />
              <ModelSelector
                v-if="models.length > 1"
                :models
                :model-value="currentModelId"
                :disabled="busy"
                @update:model-value="changeModel"
              />
            </div>
            <!-- RGAA 7.5: announced when a threshold is first crossed, not on every keystroke. -->
            <span
              class="sr-only"
              role="status"
              data-testid="chat-length-status"
            >{{ lengthNotice }}</span>
            <button
              v-if="busy"
              type="button"
              class="flex h-7 shrink-0 items-center gap-1 rounded-md border border-new-gray-dark px-2 text-xs font-medium text-new-gray-dark hover:bg-gray-100"
              @click="stopTurn"
            >
              <RiStopMiniLine
                class="size-4"
                aria-hidden="true"
              />
              {{ $t('Arrêter') }}
            </button>
            <button
              v-else
              type="submit"
              :aria-label="$t('Envoyer')"
              :aria-describedby="dailyLimitReached ? errorId : undefined"
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-new-primary text-white hover:bg-new-primary-hover disabled:cursor-not-allowed disabled:bg-new-gray-medium-clic"
              :disabled="composerDisabled || dailyLimitReached || !input.trim()"
            >
              <RiArrowUpLine
                class="size-4"
                aria-hidden="true"
              />
            </button>
          </footer>
        </div>
      </div>
      <p class="m-0 mt-1 text-right text-[11px] leading-5 text-new-gray-medium">
        {{ $t('L’assistant peut faire des erreurs.') }}
        <a
          :href="config.public.guidesAssistantMistakes"
          target="_blank"
          rel="noopener"
        >{{ $t('En savoir plus') }}</a>
      </p>
    </form>

    <ModalWithButton
      v-model="confirmingModelChange"
      :title="$t('Changer de modèle ?')"
    >
      <p class="m-0">
        {{ $t('Changer de modèle démarre une nouvelle conversation : la conversation en cours sera effacée.') }}
      </p>
      <template #footer="{ close }">
        <div class="flex w-full justify-end gap-4">
          <BrandedButton
            color="secondary"
            @click="close"
          >
            {{ $t('Annuler') }}
          </BrandedButton>
          <BrandedButton
            color="danger"
            @click="confirmModelChange"
          >
            {{ $t('Changer de modèle') }}
          </BrandedButton>
        </div>
      </template>
    </ModalWithButton>
  </section>
</template>

<script setup lang="ts">
import { RiAddLine, RiArrowUpLine, RiEditLine, RiFocus3Line, RiStopMiniLine, RiTableLine } from '@remixicon/vue'
import { computed, nextTick, ref, toRef, useId, watch } from 'vue'
import { BrandedButton, CopyButton, FormattedDate, MarkdownViewer, Tag, Tooltip, useTranslation, type ColumnDefinition } from '@datagouv/components-next'
import AssistantTimeline from './AssistantTimeline.vue'
import ModelSelector from './ModelSelector.vue'
import ReasoningBlock from './ReasoningBlock.vue'
import TokenUsage from './TokenUsage.vue'
import ToolsBlock from './ToolsBlock.vue'
import { useAssistantChat } from './useAssistantChat'
import { useAssistantModels } from './useAssistantModels'
import { isNearChatBottom, messageCreatedAt, visualizationToolResults } from '~/utils/assistant'
import { errorStatusCode, useAssistantErrorMessage } from './useAssistantErrorMessage'
import { useMessageDisplay, type ChatMessageDisplay } from './useMessageDisplay'
import { useStarterQuestions } from './useStarterQuestions'
import { useTurnTimeline, type TurnTimeline } from './useTurnTimeline'
import ModalWithButton from '~/components/Modal/ModalWithButton.vue'
import type { AssistantVisualization, VisualizationToolResult } from '~/utils/assistant'

const props = withDefaults(defineProps<{
  resourceId: string | null
  /** Sent with each message when not null: the context block mentions it. */
  visualization: AssistantVisualization | null
  columns: Array<ColumnDefinition>
  resource: { title: string, format: string | null } | null
  /** The host is publishing the visualization: an answer would change what it publishes. */
  locked?: boolean
}>(), { locked: false })

const emit = defineEmits<{
  (e: 'visualization-result', result: VisualizationToolResult): void
}>()

const config = useRuntimeConfig()
const { models, reload: reloadModels } = useAssistantModels()
const chosenModel = ref<string | null>(null)
// null once udata no longer lists the chosen model: the server then answers with its default one.
const offeredChoice = computed(() => models.value.some(model => model.id === chosenModel.value) ? chosenModel.value : null)
const { dailyLimitReached, error, messages, newConversation, sendMessage, status, stop, usage } = useAssistantChat(toRef(props, 'resourceId'), () => props.visualization, () => offeredChoice.value)

// Bound, not literal: the asset stays a plain public URL instead of being inlined by the build.
const ASSISTANT_LOGO = '/nuxt_images/assistant/assistant-logo.svg'
const ASSISTANT_SIGNATURE = '/nuxt_images/assistant/assistant-signature.webp'

const MAX_INPUT_LENGTH = 4000
const COUNTER_THRESHOLD = 3600

const input = ref('')
const counterId = useId()
const errorId = useId()
// 0 below the counter threshold, 1 past it, 2 at the limit.
const lengthLevel = computed(() => input.value.length >= MAX_INPUT_LENGTH ? 2 : input.value.length >= COUNTER_THRESHOLD ? 1 : 0)
// Changed only when a higher level is reached: editing at the limit would otherwise
// announce the two notices in turn.
const lengthNotice = ref('')
let announcedLevel = 0
watch(lengthLevel, (level) => {
  const max = MAX_INPUT_LENGTH.toLocaleString(locale)
  if (level === 0) {
    announcedLevel = 0
    lengthNotice.value = ''
  }
  else if (level > announcedLevel) {
    announcedLevel = level
    lengthNotice.value = level === 2
      ? t('Limite de {max} caractères atteinte.', { max })
      : t('Votre demande approche de la limite de {max} caractères.', { max })
  }
})
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const messagesContainerRef = ref<HTMLElement | null>(null)
// Latched on each scroll event: the user keeps the auto-scroll only while
// they stay near the bottom, so reading history is never interrupted.
const nearBottom = ref(true)

function onMessagesScroll() {
  const el = messagesContainerRef.value
  if (el) nearBottom.value = isNearChatBottom(el)
}

async function scrollMessagesToBottom() {
  await nextTick()
  const el = messagesContainerRef.value
  if (el) el.scrollTop = el.scrollHeight
}

type ChatMessage = (typeof messages.value)[number]

const buildMessageDisplay = useMessageDisplay()
const messageDisplayCache = new WeakMap<ChatMessage, ChatMessageDisplay>()

function messageDisplay(message: ChatMessage): ChatMessageDisplay {
  let display = messageDisplayCache.get(message)
  if (!display) {
    display = buildMessageDisplay(message.parts)
    messageDisplayCache.set(message, display)
  }
  return display
}

const messageIdPrefix = useId()

function answerId(message: ChatMessage): string {
  return `${messageIdPrefix}-answer-${message.id}`
}

// A tab can stay open overnight: an older question shows its day too.
function sentToday(createdAt: string): boolean {
  return new Date(createdAt).toDateString() === new Date().toDateString()
}

function questionId(message: ChatMessage): string {
  return `${messageIdPrefix}-question-${message.id}`
}

const buildTimeline = useTurnTimeline()

// Each update lists every visualization of the conversation again: one already applied must not undo the user's form changes since.
const emittedToolCalls = new Set<string>()

watch(messages, (value) => {
  if (!value.length) emittedToolCalls.clear()
  for (const result of visualizationToolResults(value)) {
    if (emittedToolCalls.has(result.toolCallId)) continue
    emittedToolCalls.add(result.toolCallId)
    emit('visualization-result', result)
  }
})

const waiting = computed(() => !props.resourceId)
// 'error' is not busy: a failed request leaves the status on 'error' until the
// next one starts, and the composer must stay usable so the user can retry.
const busy = computed(() => status.value === 'submitted' || status.value === 'streaming')
const composerDisabled = computed(() => waiting.value || busy.value || props.locked)
const assistantErrorMessage = useAssistantErrorMessage()
const errorMessage = computed(() => (error.value ? assistantErrorMessage(error.value) : null))
const conversationClosed = computed(() => errorStatusCode(error.value) === 409)
// The message the turn is being written in, once the SDK has created it.
const liveMessage = computed(() => {
  const last = messages.value.at(-1)
  return busy.value && last?.role === 'assistant' ? last : null
})
const liveTimeline = computed(() => (busy.value ? buildTimeline(liveMessage.value?.parts ?? []) : null))

// useChat publishes a new array on each chunk, with a new object for each
// changed message only: no deep watch, and finished messages are skipped.
// The end of a turn adds the copy button after the last chunk.
watch([messages, busy], () => {
  if (nearBottom.value) scrollMessagesToBottom()
})

function liveTimelineOf(message: ChatMessage): TurnTimeline | null {
  return message === liveMessage.value ? liveTimeline.value : null
}

function hasTurnBlocks(message: ChatMessage): boolean {
  const display = messageDisplay(message)
  return liveTimelineOf(message) !== null || display.reasoning.length > 0 || display.traces.length > 0
}

// User input is plain text, not markdown: render it as-is.
function userMessageText(parts: Array<{ type: string, text?: unknown }>): string {
  return parts.map(part => (part.type === 'text' && typeof part.text === 'string' ? part.text : '')).filter(Boolean).join('\n')
}

const { t, locale } = useTranslation()
const suggestions = useStarterQuestions(() => props.columns)

// The button that started it leaves the DOM with the conversation (RGAA 12.8).
async function startNewConversation() {
  newConversation()
  await nextTick()
  textareaRef.value?.focus()
}

// The question udata refused is kept for the new conversation, not swapped for the draft.
function restartConversation() {
  editedQuestionId.value = null
  draft = ''
  return startNewConversation()
}

// The server runs its default model, the first of the list, while none is chosen.
const currentModelId = computed(() => offeredChoice.value ?? models.value[0]?.id ?? null)

// udata refuses a model it no longer offers with a 400, and a conversation kept under one with a 409.
watch(error, (value) => {
  const statusCode = errorStatusCode(value)
  if (statusCode === 400 || statusCode === 409) reloadModels()
})

const pendingModelId = ref<string | null>(null)
const confirmingModelChange = computed({
  get: () => pendingModelId.value !== null,
  set: (open) => {
    if (!open) pendingModelId.value = null
  },
})

// The stored history never mixes two models: switching starts a new conversation.
function switchModel(id: string) {
  chosenModel.value = id
  newConversation()
}

function changeModel(id: string) {
  if (id === currentModelId.value) return
  if (messages.value.length) pendingModelId.value = id
  else switchModel(id)
}

function confirmModelChange() {
  const id = pendingModelId.value
  pendingModelId.value = null
  if (id !== null) switchModel(id)
}

// A suggestion only fills the composer: the user reviews it before sending.
function applySuggestion(suggestion: string) {
  input.value = suggestion
  textareaRef.value?.focus()
}

const lastQuestion = computed(() => messages.value.findLast(message => message.role === 'user') ?? null)

// udata refuses to replace an older question it still holds.
function canEdit(message: ChatMessage): boolean {
  return message === lastQuestion.value && !editedQuestion.value && !composerDisabled.value && !dailyLimitReached.value
}

const editedQuestionId = ref<string | null>(null)
const editedQuestion = computed(() => editedQuestionId.value === lastQuestion.value?.id ? lastQuestion.value : null)
// A new conversation drops the edited question: leave the edit as Cancel does.
watch(editedQuestion, (question) => {
  if (question || !editedQuestionId.value) return
  editedQuestionId.value = null
  input.value = draft
  draft = ''
})
const editBannerId = useId()
const inputDescription = computed(() => [editedQuestion.value && editBannerId, input.value.length >= COUNTER_THRESHOLD && counterId].filter(Boolean).join(' ') || undefined)

// The new answer does not undo a visualization the replaced one changed: the banner says so.
const replacedVisualization = computed<'chart' | 'indicator' | null>(() => {
  if (!editedQuestion.value) return null
  const replaced = messages.value.slice(messages.value.indexOf(editedQuestion.value) + 1)
  const last = visualizationToolResults(replaced).at(-1)
  if (!last) return null
  return last.kind === 'create' && last.visualization.content.class === 'Indicator' ? 'indicator' : 'chart'
})

// What the user was typing when the edit started, given back once the edit is left or its turn completes.
let draft = ''

function startEdit(message: ChatMessage) {
  draft = input.value
  editedQuestionId.value = message.id
  input.value = userMessageText(message.parts)
  textareaRef.value?.focus()
}

// The Cancel button leaves the DOM with the banner (RGAA 12.8).
function cancelEdit() {
  editedQuestionId.value = null
  input.value = draft
  draft = ''
  textareaRef.value?.focus()
}

// Put back if the turn fails or stops: udata keeps the conversation as it was until the turn completes.
let sentTurn: { text: string, before: ChatMessage[], editedId: string | null } | null = null

// A double click or a repeated Enter finds the composer already emptied.
function submit() {
  const text = input.value.trim()
  if (!text || composerDisabled.value || dailyLimitReached.value) return
  const editedId = editedQuestion.value?.id ?? null
  const metadata = { createdAt: new Date().toISOString() }
  sentTurn = { text, before: [...messages.value], editedId }
  editedQuestionId.value = null
  sendMessage(editedId ? { text, messageId: editedId, metadata } : { text, metadata })
  input.value = ''
}

// udata does not keep a failed or stopped turn: the screen must not show it either.
function restoreTurn({ text, before, editedId }: NonNullable<typeof sentTurn>) {
  messages.value = before
  editedQuestionId.value = editedId
  input.value = text
}

// The status cannot tell a stopped turn from a finished one: stopping drops it here.
async function stopTurn() {
  const turn = sentTurn
  sentTurn = null
  await stop()
  if (turn !== null) restoreTurn(turn)
}

// The composer stays disabled for the whole request, so give the focus back
// once the status settles (error included, to make retrying immediate).
watch(status, async (value) => {
  if (value !== 'ready' && value !== 'error') return
  if (value === 'error' && sentTurn !== null) restoreTurn(sentTurn)
  else if (sentTurn?.editedId) {
    input.value = draft
    draft = ''
  }
  sentTurn = null
  await nextTick()
  // The user may have moved to another control while waiting, such as the token usage.
  const active = document.activeElement
  if (active instanceof HTMLElement && active !== document.body && !active.matches(':disabled')) return
  textareaRef.value?.focus()
})

function handleEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  submit()
}

defineExpose({ busy })
</script>
