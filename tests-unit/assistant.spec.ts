// @vitest-environment happy-dom
import { config, flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTranslation } from '@datagouv/components-next'
import { RiCheckLine, RiErrorWarningLine } from '@remixicon/vue'
import type { ChartForApi, ColumnDefinition, IndicatorForApi } from '@datagouv/components-next'
import ChatPanel from '~/components/Assistant/ChatPanel.vue'
import ModelSelector from '~/components/Assistant/ModelSelector.vue'
import TokenUsage from '~/components/Assistant/TokenUsage.vue'
import AssistantSpinner from '~/components/Assistant/AssistantSpinner.vue'
import ToolTrace from '~/components/Assistant/ToolTrace.vue'
import AssistantTimeline from '~/components/Assistant/AssistantTimeline.vue'
import ReasoningBlock from '~/components/Assistant/ReasoningBlock.vue'
import ToolsBlock from '~/components/Assistant/ToolsBlock.vue'
import { isNearChatBottom, messageUsage, toAssistantVisualization, visualizationToolResults } from '~/utils/assistant'
import { retryAfterSeconds, useAssistantErrorMessage } from '~/components/Assistant/useAssistantErrorMessage'
import { useMessageDisplay, type ToolTrace as ToolTraceModel } from '~/components/Assistant/useMessageDisplay'
import { useStarterQuestions } from '~/components/Assistant/useStarterQuestions'
import type { AssistantVisualization } from '~/utils/assistant'

const { locale } = useTranslation()

const sendMessageMock = vi.hoisted(() => vi.fn())
const stopMock = vi.hoisted(() => vi.fn())
const newConversationMock = vi.hoisted(() => vi.fn())
const reloadModelsMock = vi.hoisted(() => vi.fn())

// The real builder, spied on to check which messages are rebuilt on each chunk.
const buildSpy = vi.hoisted(() => vi.fn())
vi.mock('~/components/Assistant/useMessageDisplay', async (importOriginal) => {
  const actual = await importOriginal<typeof import('~/components/Assistant/useMessageDisplay')>()
  return {
    ...actual,
    useMessageDisplay: () => {
      buildSpy.mockImplementation(actual.useMessageDisplay())
      return buildSpy
    },
  }
})

const buildMessageDisplay = useMessageDisplay()
const starterQuestions = (columns: Array<ColumnDefinition>) => useStarterQuestions(columns).value

// State shared with the mocked useAssistantChat. The mock factory (which runs
// after imports) fills it with real Vue refs; tests set state before mounting.
const chatState = vi.hoisted(() => ({} as {
  messages: import('vue').Ref<Array<{ id: string, role: string, parts: Array<Record<string, unknown>> }>>
  status: import('vue').Ref<string>
  error: import('vue').Ref<unknown>
  usage: import('vue').Ref<'hidden' | 'pending' | 'unavailable' | { inputTokens: number, outputTokens: number }>
  dailyLimitReached: import('vue').Ref<boolean>
}))
// The model getter the panel hands to useAssistantChat: what the next request sends.
const sentModel = vi.hoisted(() => ({ get: () => null as string | null }))
const modelsState = vi.hoisted(() => ({} as {
  value: import('vue').ShallowRef<Array<{ id: string, label: string }>>
}))

vi.mock('~/components/Assistant/useAssistantChat', async () => {
  const { ref, shallowRef } = await import('vue')
  // useChat publishes a new array, and a new object for each changed message.
  chatState.messages = shallowRef([])
  chatState.status = ref('ready')
  chatState.error = ref(null)
  chatState.usage = ref('hidden')
  chatState.dailyLimitReached = ref(false)
  return {
    useAssistantChat: (_resourceId: unknown, _visualization: unknown, model: () => string | null) => {
      sentModel.get = model
      return { ...chatState, sendMessage: sendMessageMock, stop: stopMock, newConversation: newConversationMock }
    },
  }
})

vi.mock('~/components/Assistant/useAssistantModels', async () => {
  const { shallowRef } = await import('vue')
  modelsState.value = shallowRef([])
  return { useAssistantModels: () => ({ models: modelsState.value, reload: reloadModelsMock }) }
})

// The real Toggletip teleports its panel to #tooltips and needs the Nuxt injections.
const ToggletipStub = {
  props: ['buttonProps'],
  template: '<div><button v-bind="buttonProps"><slot /></button><slot name="toggletip" :close="() => {}" /></div>',
}

// The real modal is a Headless UI Dialog wired to Nuxt: the stub keeps its v-model and its footer's close.
const ModalWithButtonStub = {
  props: ['modelValue', 'title'],
  emits: ['update:modelValue'],
  template: '<div v-if="modelValue" role="dialog" :aria-label="title"><slot /><slot name="footer" :close="() => $emit(\'update:modelValue\', false)" /></div>',
}

// File-wide rather than per mount: the TokenUsage tests mount the real component too, not only the panels.
config.global.stubs = { Toggletip: ToggletipStub, ModalWithButton: ModalWithButtonStub }

const GPT = { id: 'gpt-oss-120b', label: 'GPT-OSS-120B' }
const MISTRAL = { id: 'mistral-medium-3-5', label: 'Mistral Medium 3.5' }

function assistantTextMessage(text: string) {
  return {
    id: `msg-${Math.random().toString(36).slice(2)}`,
    role: 'assistant',
    parts: [{ type: 'text', text }],
  }
}

function sentQuestion(text: string) {
  return { text, metadata: { createdAt: expect.any(String) } }
}

type PanelResource = { title: string, format: string | null }

const GUIDE_URL = 'https://guides.example/assistant-mistakes'

// Unmounted after each test: a panel left mounted keeps watching the shared chat state.
const mountedPanels: Array<ReturnType<typeof mount>> = []

function mountPanel(
  resourceId: string | null,
  visualization: AssistantVisualization | null = null,
  { columns = [], resource = resourceId ? { title: 'Table parquet A', format: 'parquet' } : null }: { columns?: Array<ColumnDefinition>, resource?: PanelResource | null } = {},
) {
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { guidesAssistantMistakes: GUIDE_URL } }))
  const wrapper = mount(ChatPanel, {
    props: { resourceId, visualization, columns, resource },
    attachTo: document.body,
    global: {
      mocks: { $t: (key: string) => key },
    },
  })
  mountedPanels.push(wrapper)
  return wrapper
}

const CHART_CONTENT = {
  class: 'Chart',
  x_axis: { column_x: 'annee', type: 'discrete', sort_x_by: 'axis_x', sort_x_direction: 'asc', limit: null },
  y_axis: { label: null, unit: null, unit_position: null, min: null, max: null },
  series: [{ type: 'line', column_y: 'pop', aggregate_y: 'sum', resource_id: 'r1', column_x_name_override: null, filters: null }],
}

/** `visualization` of a `create_chart` output, as udata sends it. */
const CHART_DRAFT = { title: 'Population', description: '', content: CHART_CONTENT }

/** `visualization` of a `create_indicator` output, as udata sends it. */
const INDICATOR_DRAFT = {
  title: 'Logements au total',
  description: 'Somme des logements',
  content: { class: 'Indicator', resource_id: 'r1', column: 'logements', aggregate: 'sum', filters: null, unit: null, unit_position: 'suffix' },
}

function traceOf(part: Record<string, unknown>) {
  return buildMessageDisplay([part]).traces[0] ?? null
}

describe('toAssistantVisualization', () => {
  const filter = { _cls: 'Filter', column: 'reg', condition: 'exact', value: '11' } as const
  const owned = { private: true, extras: { secret: 1 }, owner: 'u1', organization: null }
  const chart = {
    ...CHART_DRAFT,
    ...owned,
    content: { ...CHART_CONTENT, series: [{ ...CHART_CONTENT.series[0], filters: filter }] },
  } as unknown as ChartForApi

  it('keeps only what the assistant needs of a chart', () => {
    expect(toAssistantVisualization(chart, true)).toEqual({
      exists: true,
      title: 'Population',
      description: '',
      content: {
        class: 'Chart',
        x_axis: CHART_CONTENT.x_axis,
        y_axis: CHART_CONTENT.y_axis,
        series: [{ type: 'line', column_y: 'pop', aggregate_y: 'sum', resource_id: 'r1', filters: filter }],
      },
    })
  })

  it('tells a new visualization from a saved one', () => {
    expect(toAssistantVisualization(chart, false)).toMatchObject({ exists: false })
  })

  it('sends an indicator in the shape of the API, without its owner, privacy or extras', () => {
    const indicator = { ...INDICATOR_DRAFT, ...owned, content: { ...INDICATOR_DRAFT.content, filters: filter, unit: 'logements' } } as unknown as IndicatorForApi
    expect(toAssistantVisualization(indicator, true)).toEqual({
      exists: true,
      title: 'Logements au total',
      description: 'Somme des logements',
      content: { class: 'Indicator', resource_id: 'r1', column: 'logements', aggregate: 'sum', filters: filter, unit: 'logements', unit_position: 'suffix' },
    })
  })
})

function toolMessage(type: string, output: unknown, toolCallId = 'c1') {
  return { role: 'assistant', parts: [{ type, toolCallId, state: 'output-available', input: {}, output }] }
}

describe('visualizationToolResults', () => {
  it('extracts create and update results in order', () => {
    const results = visualizationToolResults([
      { id: 'u', role: 'user', parts: [{ type: 'text', text: 'hi' }] },
      {
        id: 'a',
        role: 'assistant',
        parts: [
          { type: 'tool-create_chart', toolCallId: 'c1', state: 'output-available', input: {}, output: { status: 'ok', visualization: CHART_DRAFT, more_groups: true } },
          { type: 'tool-query_data', toolCallId: 'q1', state: 'output-available', input: {}, output: { status: 'ok', table: '', rows: 0, total: 0, more_groups: false } },
          { type: 'tool-update_chart', toolCallId: 'c2', state: 'output-available', input: {}, output: { status: 'ok', patch: { title: 'Nouveau', content: { class: 'Chart' } } } },
        ],
      },
    ])

    expect(results).toEqual([
      { toolCallId: 'c1', kind: 'create', visualization: CHART_DRAFT, value: null },
      { toolCallId: 'c2', kind: 'update', patch: { title: 'Nouveau', content: { class: 'Chart' } } },
    ])
  })

  it('reads a created indicator with the value udata read', () => {
    expect(visualizationToolResults([toolMessage('tool-create_indicator', { status: 'ok', visualization: INDICATOR_DRAFT, value: 1234 })])).toEqual([
      { toolCallId: 'c1', kind: 'create', visualization: INDICATOR_DRAFT, value: 1234 },
    ])
  })

  it.each([null, undefined, '12', Number.NaN])('reads a created indicator without a usable value (%j)', (value) => {
    expect(visualizationToolResults([toolMessage('tool-create_indicator', { status: 'ok', visualization: INDICATOR_DRAFT, value })])).toEqual([
      { toolCallId: 'c1', kind: 'create', visualization: INDICATOR_DRAFT, value: null },
    ])
  })

  it('reads a created visualization by its class, not by the tool name', () => {
    expect(visualizationToolResults([toolMessage('tool-create_chart', { status: 'ok', visualization: INDICATOR_DRAFT })])).toEqual([
      { toolCallId: 'c1', kind: 'create', visualization: INDICATOR_DRAFT, value: null },
    ])
  })

  // Both carry the class Chart: only the tool tells the whole chart from its changes.
  it('tells an update from a creation by the tool name', () => {
    const changes = { content: { class: 'Chart', type: 'histogram', y_axis: { unit: '€' } } }
    expect(visualizationToolResults([toolMessage('tool-update_chart', { status: 'ok', patch: changes })])).toEqual([
      { toolCallId: 'c1', kind: 'update', patch: changes },
    ])
    expect(visualizationToolResults([toolMessage('tool-update_chart', { status: 'ok', patch: CHART_DRAFT })])).toEqual([
      { toolCallId: 'c1', kind: 'update', patch: CHART_DRAFT },
    ])
  })

  it('keeps only the title, description and content of a created visualization', () => {
    expect(visualizationToolResults([toolMessage('tool-create_chart', { status: 'ok', visualization: { ...CHART_DRAFT, owner: 'u1', private: true } })])).toEqual([
      { toolCallId: 'c1', kind: 'create', visualization: CHART_DRAFT, value: null },
    ])
  })

  it('ignores the former output shapes', () => {
    expect(visualizationToolResults([
      toolMessage('tool-create_chart', { status: 'ok', chart: { ...CHART_DRAFT, ...CHART_CONTENT }, more_groups: false }, 'a'),
      toolMessage('tool-create_chart', { status: 'ok', visualization: { ...CHART_DRAFT, ...CHART_CONTENT, content: undefined } }, 'b'),
      toolMessage('tool-update_chart', { status: 'ok', visualization: { title: 'T', content: { class: 'Chart' } } }, 'd'),
    ])).toEqual([])
  })

  it('skips error results and incomplete calls', () => {
    expect(visualizationToolResults([
      {
        role: 'assistant',
        parts: [
          { type: 'tool-create_chart', toolCallId: 'e', state: 'output-available', output: { status: 'error', errors: ['x'] } },
          { type: 'tool-create_indicator', toolCallId: 'i', state: 'input-available', input: {} },
          { type: 'tool-update_chart', toolCallId: 's', state: 'input-streaming' },
          { type: 'tool-update_chart', toolCallId: 'o', state: 'output-error', errorText: 'boom' },
        ],
      },
    ])).toEqual([])
  })

  it('skips malformed outputs, other tools and messages', () => {
    expect(visualizationToolResults([
      null,
      'text',
      { role: 'assistant' },
      { role: 'assistant', parts: [
        { type: 'tool-create_chart', toolCallId: 'a', state: 'output-available', output: { status: 'ok' } },
        { type: 'tool-create_chart', toolCallId: 'b', state: 'output-available', output: { status: 'ok', visualization: { ...CHART_DRAFT, content: { class: 'Chart', series: 'nope' } } } },
        { type: 'tool-create_chart', toolCallId: 'c', state: 'output-available', output: 'texte' },
        { type: 'tool-query_data', toolCallId: 'd', state: 'output-available', output: { status: 'ok', visualization: CHART_DRAFT } },
        { type: 'tool-create_chart', state: 'output-available', output: { status: 'ok', visualization: CHART_DRAFT } },
      ] },
    ])).toEqual([])
  })

  it.each([
    ['an unknown class', { ...INDICATOR_DRAFT, content: { ...INDICATOR_DRAFT.content, class: 'Map' } }],
    ['no class', { ...INDICATOR_DRAFT, content: { ...INDICATOR_DRAFT.content, class: undefined } }],
    ['an unknown aggregate', { ...INDICATOR_DRAFT, content: { ...INDICATOR_DRAFT.content, aggregate: 'median' } }],
    ['no resource', { ...INDICATOR_DRAFT, content: { ...INDICATOR_DRAFT.content, resource_id: null } }],
    ['no title', { ...INDICATOR_DRAFT, title: undefined }],
    ['a description that is not a string', { ...INDICATOR_DRAFT, description: 3 }],
  ])('skips a created indicator with %s', (_case, visualization) => {
    expect(visualizationToolResults([toolMessage('tool-create_indicator', { status: 'ok', visualization })])).toEqual([])
  })

  // The chart is turned into form fields right away: a missing axis must not throw there.
  it.each([
    ['no x axis', { ...CHART_CONTENT, x_axis: undefined }],
    ['an x axis array', { ...CHART_CONTENT, x_axis: [] }],
    ['a y axis array', { ...CHART_CONTENT, y_axis: [] }],
    ['a series that is not an object', { ...CHART_CONTENT, series: [null] }],
    ['a series array entry', { ...CHART_CONTENT, series: [[]] }],
    ['a content array', [CHART_CONTENT]],
  ])('skips a created chart with %s', (_case, content) => {
    expect(visualizationToolResults([toolMessage('tool-create_chart', { status: 'ok', visualization: { ...CHART_DRAFT, content } })])).toEqual([])
  })

  it('reads a created chart without a Y axis', () => {
    const visualization = { ...CHART_DRAFT, content: { ...CHART_CONTENT, y_axis: null } }
    expect(visualizationToolResults([toolMessage('tool-create_chart', { status: 'ok', visualization })])).toHaveLength(1)
  })

  // The changes are applied field by field: a Y axis that is not an object would throw there.
  it.each([
    ['no content', { title: 'T' }],
    ['an indicator content', { title: 'T', content: { class: 'Indicator' } }],
    ['a y axis that is not an object', { content: { class: 'Chart', y_axis: 'x' } }],
    ['a title that is not a string', { title: 3, content: { class: 'Chart' } }],
  ])('skips chart changes with %s', (_case, changes) => {
    expect(visualizationToolResults([toolMessage('tool-update_chart', { status: 'ok', patch: changes })])).toEqual([])
  })
})

describe('useMessageDisplay', () => {
  it('keeps every non-blank text in its order, those before the tools included, and drops the raw reasoning', () => {
    const display = buildMessageDisplay([
      { type: 'reasoning', text: 'The user wants a chart' },
      { type: 'text', text: 'Bonjour' },
      { type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'ok', table: 'n\n1', rows: 1, total: 1, more_groups: false } },
      { type: 'text', text: ' ' },
      { type: 'text', text: 'Voici' },
    ])
    expect(display.texts).toEqual(['Bonjour', 'Voici'])
    expect(JSON.stringify(display)).not.toContain('The user wants')
  })

  it('gives the trace and the reasoning the same row count: the rows the query matches', () => {
    const display = buildMessageDisplay([{ type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'ok', table: 'n\n1', rows: 50, total: 1234, more_groups: false } }])
    const count = (1234).toLocaleString(locale)
    expect(display.traces[0]!.summary).toBe(`${count} lignes`)
    expect(display.reasoning).toEqual([`J’ai interrogé les données nécessaires à la réponse. Le résultat retenu contient ${count} lignes.`])
  })

  it('tells whether a tool call is still running', () => {
    expect(buildMessageDisplay([{ type: 'tool-query_data', state: 'input-streaming' }]).toolsRunning).toBe(true)
    expect(buildMessageDisplay([{ type: 'tool-query_data', state: 'input-available', input: {} }]).toolsRunning).toBe(true)
    expect(buildMessageDisplay([{ type: 'tool-query_data', state: 'output-error', input: {}, errorText: 'boom' }]).toolsRunning).toBe(false)
    expect(buildMessageDisplay([{ type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'ok', table: 'n\n1', rows: 1, total: 1, more_groups: false } }]).toolsRunning).toBe(false)
  })

  it('flags a tool refusal as an error, without an error text', () => {
    expect(traceOf({ type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'error', errors: ['Unknown column: x.'] } }))
      .toMatchObject({ error: true, errorText: null, summary: 'Requête non exécutée', output: 'Unknown column: x.' })
  })

  it('hides a failed call once the same tool succeeds, but not while its retry runs', () => {
    const refused = { type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'error', errors: ['Unknown column: x.'] } }
    const ok = { type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'ok', table: 'n\n1', rows: 1, total: 1, more_groups: false } }
    expect(buildMessageDisplay([refused, ok]).traces).toHaveLength(1)

    const retrying = buildMessageDisplay([{ type: 'tool-query_data', state: 'output-error', input: {}, errorText: 'boom' }, { type: 'tool-query_data', state: 'input-streaming' }]).traces
    expect(retrying).toHaveLength(2)
    expect(retrying[0]!.error).toBe(true)

    const otherTool = buildMessageDisplay([{ type: 'tool-query_data', state: 'output-error', input: {}, errorText: 'boom' }, { type: 'tool-create_chart', state: 'output-available', input: {}, output: { status: 'ok', visualization: CHART_DRAFT, more_groups: false } }]).traces
    expect(otherTool).toHaveLength(2)
  })

  it('carries the query_data table on the trace and truncates it', () => {
    const query = (table: string) => traceOf({ type: 'tool-query_data', state: 'output-available', output: { status: 'ok', table, rows: 1, total: 1, more_groups: false } })
    expect(query('col1 | col2\nval1 | val2')?.output).toBe('col1 | col2\nval1 | val2')
    const trace = query('x'.repeat(2001))
    expect(trace?.output).toHaveLength(2001)
    expect(trace?.output?.endsWith('…')).toBe(true)
  })

  it('carries the query_data errors on the trace', () => {
    expect(traceOf({ type: 'tool-query_data', state: 'output-available', output: { status: 'error', errors: ['Unknown column: x.', 'Other.'] } })?.output)
      .toBe('Unknown column: x. ; Other.')
  })

  it('only carries the query_data output', () => {
    expect(traceOf({ type: 'tool-other', state: 'output-available', output: 'year: int' })?.output).toBeNull()
    expect(traceOf({ type: 'tool-create_chart', state: 'output-available', output: { status: 'error', errors: ['x'] } })?.output).toBeNull()
  })

  it('shows the error text of a failed tool', () => {
    expect(traceOf({ type: 'tool-query_data', state: 'output-error', errorText: 'boom' })).toMatchObject({ error: true, summary: 'boom' })
    expect(traceOf({ type: 'tool-query_data', state: 'output-error' })).toMatchObject({ error: true, summary: 'Échec de l’opération' })
  })
})

describe('summarizes chart tool traces', () => {
  const summaryOf = (part: Record<string, unknown>) => traceOf({ state: 'output-available', input: {}, ...part })?.summary

  it('shows a running summary for an unfinished query', () => {
    expect(summaryOf({ type: 'tool-query_data', state: 'input-streaming' })).toBe('Exécution en cours')
  })

  it.each([
    ['one row', { status: 'ok', table: 'a\n1', rows: 1, total: 1, more_groups: false }, '1 ligne'],
    ['several rows', { status: 'ok', table: 'a\n1\n2\n3', rows: 3, total: 3, more_groups: false }, '3 lignes'],
    // Formatted in the displayed locale (fr: narrow no-break space), not in happy-dom's en-US navigator language.
    ['a truncated table', { status: 'ok', table: 'a\n1\n2', rows: 2, total: 2187, more_groups: false }, '2\u202f187 lignes'],
    ['an aggregate with more groups', { status: 'ok', table: 'a | b\n1 | 2', rows: 50, total: null, more_groups: true }, '50 lignes, plus de 50 valeurs'],
    ['an empty result', { status: 'ok', table: '', rows: 0, total: 0, more_groups: false }, 'Aucune ligne'],
    ['an error', { status: 'error', errors: ['Unknown column: x.'] }, 'Requête non exécutée'],
  ])('query_data: %s', (_case, output, summary) => {
    expect(summaryOf({ type: 'tool-query_data', output })).toBe(summary)
  })

  it.each([
    ['a text output', 'a | b'],
    ['no row count', { status: 'ok', table: 'a' }],
    ['a string row count', { status: 'ok', table: 'a', rows: '3', total: null }],
    ['an unknown status', { status: 'pending', rows: 3 }],
  ])('query_data falls back to the static summary for %s', (_case, output) => {
    expect(summaryOf({ type: 'tool-query_data', output })).toBe('Je calcule la réponse à partir des données')
  })

  it('create_chart', () => {
    expect(summaryOf({ type: 'tool-create_chart', output: { status: 'ok', visualization: CHART_DRAFT, more_groups: false } })).toBe('Graphique créé')
    expect(summaryOf({ type: 'tool-create_chart', output: { status: 'error', errors: ['Colonne inconnue : x', 'Autre'] } })).toBe('Colonne inconnue : x ; Autre')
    expect(summaryOf({ type: 'tool-create_chart', state: 'input-available' })).toBe('Je construis le graphique')
  })

  it('create_indicator', () => {
    expect(traceOf({ type: 'tool-create_indicator', state: 'input-available', input: {} })).toMatchObject({ label: 'Création de l’indicateur', summary: 'Je construis l’indicateur' })
    expect(summaryOf({ type: 'tool-create_indicator', output: { status: 'error', errors: ['Colonne inconnue : x', 'Autre'] } })).toBe('Colonne inconnue : x ; Autre')
  })

  const formatted = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)

  it.each([
    [1234567, `Indicateur créé : ${formatted(1234567)}`],
    [12.5, `Indicateur créé : ${formatted(12.5)}`],
    [12.3456, `Indicateur créé : ${formatted(12.3456)}`],
    [null, 'Indicateur créé'],
    ['12', 'Indicateur créé'],
  ])('create_indicator with the value %j', (value, summary) => {
    expect(summaryOf({ type: 'tool-create_indicator', toolCallId: 'i1', output: { status: 'ok', visualization: INDICATOR_DRAFT, value } })).toBe(summary)
  })

  it('create_indicator shows the value with its unit, as the indicator viewer does', () => {
    for (const [unitPosition, summary] of [['suffix', `Indicateur créé : ${formatted(1234.5)}\u00A0logements`], ['prefix', `Indicateur créé : logements\u00A0${formatted(1234.5)}`]]) {
      const visualization = { ...INDICATOR_DRAFT, content: { ...INDICATOR_DRAFT.content, unit: 'logements', unit_position: unitPosition } }
      expect(summaryOf({ type: 'tool-create_indicator', toolCallId: 'i1', output: { status: 'ok', visualization, value: 1234.5 } })).toBe(summary)
    }
  })

  it('create_indicator claims no value for an indicator the parser refused', () => {
    const malformed = { ...INDICATOR_DRAFT, content: { ...INDICATOR_DRAFT.content, aggregate: 'median' } }
    expect(summaryOf({ type: 'tool-create_indicator', toolCallId: 'i1', output: { status: 'ok', visualization: malformed, value: 12 } })).toBe('Indicateur créé')
  })

  // The French keys, as no catalog is loaded in tests.
  it.each([
    [{ title: 'T', content: { class: 'Chart' } }, 'Titre modifié'],
    [{ title: 'T', content: { class: 'Chart', y_axis: { unit: '€' } } }, 'Titre et unité modifiés'],
    [{ title: 'T', description: 'd', content: { class: 'Chart', y_axis: { unit: '€' } } }, 'Titre, description et unité modifiés'],
    [{ content: { class: 'Chart', type: 'histogram', y_axis: { label: 'L', min: 0, max: 5 } } }, 'Type, libellé de l’axe Y et bornes modifiés'],
    [{ content: { class: 'Chart', y_axis: { min: 0 } } }, 'Bornes modifiées'],
    [{ description: 'd', content: { class: 'Chart' } }, 'Description modifiée'],
    [{ content: { class: 'Chart', y_axis: { unit: '€' } } }, 'Unité modifiée'],
    [{ content: { class: 'Chart', y_axis: { unit_position: 'prefix' } } }, 'Position de l’unité modifiée'],
    [{ description: 'd', content: { class: 'Chart', y_axis: { max: 1 } } }, 'Description et bornes modifiées'],
    [{ description: 'd', content: { class: 'Chart', y_axis: { unit: '€' } } }, 'Description et unité modifiées'],
  ])('update_chart %j', (changes, summary) => {
    expect(traceOf({ type: 'tool-update_chart', toolCallId: 'u1', state: 'output-available', output: { status: 'ok', patch: changes } })?.summary).toBe(summary)
  })

  it('update_chart falls back to the static summary for changes it cannot read', () => {
    expect(summaryOf({ type: 'tool-update_chart', toolCallId: 'u1', output: { status: 'ok', patch: { title: 'T' } } })).toBe('Je modifie le graphique')
  })

  it('update_chart reports errors', () => {
    expect(summaryOf({ type: 'tool-update_chart', output: { status: 'error', errors: ['Nope'] } })).toBe('Nope')
  })
})

describe('useStarterQuestions', () => {
  const OPENER = 'Quel graphique peut-on faire avec ces données ?'

  it('suggests charts crossing the first useful dimension and measure', () => {
    const questions = starterQuestions([
      { name: '__id', type: 'number' },
      { name: 'departement', type: 'categorical' },
      { name: 'population', type: 'number' },
    ])

    expect(questions).toEqual([
      OPENER,
      'Fais un histogramme de la somme de « population » par « departement »',
      'Compte les lignes par « departement »',
      'Montre la moyenne de « population » par « departement »',
    ])
  })

  // buildColumnsFromProfile types a year column stored as an integer as a number.
  it('skips identifier, code, year and free-text columns', () => {
    const questions = starterQuestions([
      { name: 'code_insee', type: 'number' },
      { name: 'annee', type: 'number' },
      { name: 'url', type: 'text' },
      { name: 'region_id', type: 'categorical' },
      { name: 'date', type: 'date' },
    ])

    expect(questions).toEqual([
      OPENER,
      'Trace l’évolution du nombre de lignes selon « date »',
      'Propose-moi un graphique pertinent pour cette ressource',
    ])
  })

  it('suggests charts on the vote counts of « Table parquet A », not on its reference or free-text title', () => {
    // Column names and types as api-tabular profiles that parquet resource.
    const questions = starterQuestions([
      { name: 'id', type: 'text' },
      { name: 'url', type: 'text' },
      { name: 'date', type: 'date' },
      { name: 'pour', type: 'number' },
      { name: 'title', type: 'text' },
      { name: 'contre', type: 'number' },
      { name: 'votants', type: 'number' },
      { name: 'dossier_ref', type: 'number' },
      { name: 'suffrages_exprimes', type: 'number' },
    ])

    expect(questions).toEqual([
      OPENER,
      'Trace l’évolution de « pour » selon « date »',
      'Propose-moi un graphique pertinent pour cette ressource',
    ])
  })

  it('skips reference and number identifiers as measures, but not measures sharing their letters', () => {
    for (const name of ['dossier_ref', 'ref_dossier', 'reference', 'num_dossier', 'numero', 'numéro_ligne']) {
      const questions = starterQuestions([{ name, type: 'number' }, { name: 'date', type: 'date' }])
      expect(questions, name).toContain('Trace l’évolution du nombre de lignes selon « date »')
    }
    for (const name of ['montant_numeraire', 'nombre_refus', 'preference']) {
      const questions = starterQuestions([{ name, type: 'number' }, { name: 'date', type: 'date' }])
      expect(questions, name).toContain(`Trace l’évolution de « ${name} » selon « date »`)
    }
  })

  it('skips free-text columns as dimensions', () => {
    for (const name of ['title', 'titre', 'description', 'libelle_long', 'commentaire', 'url']) {
      expect(starterQuestions([{ name, type: 'text' }]), name).toEqual([
        OPENER,
        'Propose-moi un graphique pertinent pour cette ressource',
      ])
    }
  })

  it('prefers a categorical column over a text column as dimension', () => {
    const questions = starterQuestions([
      { name: 'nom', type: 'text' },
      { name: 'region', type: 'categorical' },
    ])

    expect(questions).toContain('Compte les lignes par « region »')
  })

  it('compares two dimensions when there is no measure nor date', () => {
    const questions = starterQuestions([
      { name: 'commune', type: 'text' },
      { name: 'ouvert', type: 'boolean' },
    ])

    expect(questions).toEqual([
      OPENER,
      'Compte les lignes par « commune »',
      'Compare le nombre de lignes par « ouvert »',
    ])
  })
})

describe('isNearChatBottom', () => {
  function scrolledTo(scrollTop: number, scrollHeight = 1000, clientHeight = 200) {
    return { scrollTop, scrollHeight, clientHeight }
  }

  it('returns true within the threshold and false far from the bottom', () => {
    expect(isNearChatBottom(scrolledTo(720))).toBe(true)
    expect(isNearChatBottom(scrolledTo(800))).toBe(true)
    expect(isNearChatBottom(scrolledTo(0))).toBe(false)
    expect(isNearChatBottom(scrolledTo(700), 100)).toBe(true)
  })
})

describe('useAssistantErrorMessage', () => {
  const errorMessage = useAssistantErrorMessage()
  it('maps status codes and falls back', () => {
    expect(errorMessage(Object.assign(new Error('x'), { statusCode: 401 }))).toContain('Veuillez vous reconnecter')
    expect(errorMessage(Object.assign(new Error('x'), { statusCode: 409 }))).toBe('Cette conversation ne peut pas continuer.')
    expect(errorMessage(Object.assign(new Error('x'), { statusCode: 413 }))).toBe('Votre message est trop long.')
    expect(errorMessage(Object.assign(new Error('x'), { statusCode: 429 }))).toContain('Trop de demandes, réessayez dans un instant.')
    expect(errorMessage(Object.assign(new Error('x'), { statusCode: 503 }))).toContain('Assistant indisponible')
    expect(errorMessage(new TypeError('fetch failed'))).toContain('Une erreur est survenue')
  })

  const refused = (statusCode: number, responseBody: string) => Object.assign(new Error(responseBody), { name: 'AI_APICallError', statusCode, responseBody })

  it('shows udata\'s localized message for a 4xx that has one', () => {
    expect(errorMessage(refused(400, '{"message": "Modèle de l’assistant inconnu."}'))).toBe('Modèle de l’assistant inconnu.')
    expect(errorMessage(refused(409, '{"message": "Cette conversation utilise un autre modèle. Commencez-en une nouvelle."}')))
      .toBe('Cette conversation utilise un autre modèle. Commencez-en une nouvelle.')
    expect(errorMessage(refused(429, '{"message": "Vous avez atteint la limite d’utilisation de l’assistant pour aujourd’hui. Réessayez dans 5 heures."}')))
      .toBe('Vous avez atteint la limite d’utilisation de l’assistant pour aujourd’hui. Réessayez dans 5 heures.')
  })

  it('keeps its own text where udata answers werkzeug\'s English default', () => {
    expect(errorMessage(refused(401, '{"message": "The server could not verify that you are authorized."}'))).toContain('Veuillez vous reconnecter')
    expect(errorMessage(refused(413, '{"message": "The data value transmitted exceeds the capacity limit."}'))).toBe('Votre message est trop long.')
  })

  it.each([
    ['an HTML page', '<html><body>Bad Request</body></html>'],
    ['JSON without a message', '{"status": 409}'],
    ['an empty body', ''],
  ])('falls back to its own text for a 4xx body that is %s', (_name, body) => {
    expect(errorMessage(refused(409, body))).toBe('Cette conversation ne peut pas continuer.')
    expect(errorMessage(refused(400, body))).toContain('Une erreur est survenue')
  })

  it('reads udata\'s retry_after when it is a number', () => {
    expect(retryAfterSeconds(refused(429, '{"message": "…", "retry_after": 75600}'))).toBe(75600)
    expect(retryAfterSeconds(refused(429, '{"message": "…", "retry_after": "75600"}'))).toBeUndefined()
    expect(retryAfterSeconds(refused(429, '{"message": "…"}'))).toBeUndefined()
    expect(retryAfterSeconds(refused(429, 'null'))).toBeUndefined()
    expect(retryAfterSeconds(refused(429, '<html></html>'))).toBeUndefined()
    expect(retryAfterSeconds(new Error('Le service d’IA reçoit trop de demandes.'))).toBeUndefined()
  })

  // useChat turns an error event into `new Error(errorText)`.
  it('shows the localized text of an error event of the stream', () => {
    const text = 'Le service d’IA reçoit trop de demandes. Réessayez dans quelques instants.'
    expect(errorMessage(new Error(text))).toBe(text)
    expect(errorMessage(new Error(''))).toContain('Une erreur est survenue')
    expect(errorMessage(Object.assign(new Error('The response body is empty.'), { name: 'AI_EmptyResponseBodyError' }))).toContain('Une erreur est survenue')
  })
})

describe('AssistantSpinner', () => {
  function stubReducedMotion(matches: boolean) {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('cycles its frames, then clears its timer on unmount', async () => {
    stubReducedMotion(false)
    const wrapper = mount(AssistantSpinner)
    const first = wrapper.text()

    await vi.advanceTimersByTimeAsync(80)
    expect(wrapper.text()).not.toBe(first)
    expect(wrapper.attributes('aria-hidden')).toBe('true')

    // Mounting itself leaves an unrelated timer: compare counts around the unmount.
    const timersWhileMounted = vi.getTimerCount()
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(timersWhileMounted - 1)
  })

  it('holds a still frame without any timer under reduced motion', async () => {
    stubReducedMotion(true)
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval')
    const wrapper = mount(AssistantSpinner)
    const still = wrapper.text()

    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.text()).toBe(still)
    expect(setIntervalSpy).not.toHaveBeenCalled()
  })
})

/** The collapsible panel of a trace or reasoning block, found through its toggle button. */
function panelOf(block: Pick<ReturnType<typeof mount>, 'find'>) {
  return block.find(`[id="${block.find('button').attributes('aria-controls')}"]`)
}

describe('ToolTrace', () => {
  const trace: ToolTraceModel = {
    label: 'Interrogation des données',
    summary: 'Je calcule la réponse à partir des données',
    error: false,
    errorText: null,
    output: null,
  }

  function mountTrace() {
    return mount(ToolTrace, { props: { trace } })
  }

  // headlessui links the button once the panel is mounted, a tick later.
  it('links the toggle button to the panel with aria-controls', async () => {
    const wrapper = mountTrace()
    await nextTick()
    const button = wrapper.find('button')

    expect(button.attributes('aria-expanded')).toBe('false')
    expect(panelOf(wrapper).exists()).toBe(true)
  })

  it('names the toggle button with the label and the summary', () => {
    const button = mountTrace().find('button')

    // No aria-label: the accessible name is the visible label and summary.
    expect(button.attributes('aria-label')).toBeUndefined()
    expect(button.text()).toContain('Interrogation des données')
    expect(button.text()).toContain('Je calcule la réponse à partir des données')
  })

  it('keeps the collapsed panel inert and removes inert when expanded', async () => {
    const wrapper = mountTrace()
    await nextTick()

    expect(panelOf(wrapper).attributes('inert')).toBeDefined()

    await wrapper.find('button').trigger('click')
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true')
    expect(panelOf(wrapper).attributes('inert')).toBeUndefined()
  })

  it('renders the string output in a pre block when expanded', async () => {
    const wrapper = mount(ToolTrace, { props: { trace: { ...trace, output: 'col1 | col2\nval1 | val2' } } })
    await wrapper.find('button').trigger('click')

    const blocks = wrapper.findAll('pre')
    expect(blocks).toHaveLength(1)
    expect(blocks[0]!.text()).toBe('col1 | col2\nval1 | val2')
  })

  it('draws the trace as a bordered card, unlike the reasoning and tools blocks', () => {
    expect(mountTrace().find('section').classes()).toContain('border')
  })

  it('renders no output block when the trace output is null', async () => {
    const wrapper = mountTrace()
    await wrapper.find('button').trigger('click')

    expect(wrapper.findAll('pre')).toHaveLength(0)
  })
})

const TIMELINE = {
  title: 'Analyse des résultats',
  steps: [
    { label: 'Calcul effectué sur les données', status: 'complete' as const },
    { label: 'J’interprète les résultats obtenus', status: 'active' as const },
  ],
}

describe('AssistantTimeline', () => {
  it('announces only the active step in a status region', () => {
    const wrapper = mount(AssistantTimeline, { props: { timeline: TIMELINE } })
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.find('.sr-only').text()).toBe('J’interprète les résultats obtenus')
    const visual = wrapper.find('[aria-hidden="true"]')
    expect(visual.text()).toContain('Analyse des résultats')
    expect(visual.text()).toContain('Calcul effectué sur les données')
  })

  it('animates the active step only, its label repeated for the shimmer', () => {
    const shimmers = mount(AssistantTimeline, { props: { timeline: TIMELINE } }).findAll('.assistant-shimmer')
    expect(shimmers).toHaveLength(1)
    expect(shimmers[0]!.attributes('data-text')).toBe('J’interprète les résultats obtenus')
  })

  it('announces the last of several active steps', () => {
    const timeline = {
      title: 'Analyse en cours',
      steps: [
        { label: 'Je calcule la réponse à partir des données', status: 'active' as const },
        { label: 'Je prépare le graphique à partir des résultats', status: 'active' as const },
      ],
    }
    const wrapper = mount(AssistantTimeline, { props: { timeline } })
    expect(wrapper.find('.sr-only').text()).toBe('Je prépare le graphique à partir des résultats')
    expect(wrapper.findAll('.assistant-shimmer')).toHaveLength(2)
  })

  it('marks a failed step with the warning icon, not the check, and announces the active step only', () => {
    const timeline = {
      title: 'Analyse en cours',
      steps: [
        { label: 'Calcul effectué sur les données', status: 'complete' as const },
        { label: 'Un calcul doit être corrigé avant de poursuivre', status: 'failed' as const },
        { label: 'Je calcule la réponse à partir des données', status: 'active' as const },
      ],
    }
    const wrapper = mount(AssistantTimeline, { props: { timeline } })
    const items = wrapper.findAll('li')
    expect(items[0]!.findComponent(RiCheckLine).exists()).toBe(true)
    expect(items[1]!.findComponent(RiCheckLine).exists()).toBe(false)
    expect(items[1]!.findComponent(RiErrorWarningLine).exists()).toBe(true)
    expect(items[1]!.text()).toBe('Un calcul doit être corrigé avant de poursuivre')
    expect(items[1]!.find('.assistant-shimmer').exists()).toBe(false)
    expect(wrapper.find('.sr-only').text()).toBe('Je calcule la réponse à partir des données')
  })

  it('announces nothing when no step is active', () => {
    const timeline = { title: 'Analyse des résultats', steps: [{ label: 'Calcul effectué sur les données', status: 'complete' as const }] }
    expect(mount(AssistantTimeline, { props: { timeline } }).find('.sr-only').text()).toBe('')
  })
})

describe('ReasoningBlock', () => {
  const mountBlock = (sentences: string[]) => mount(ReasoningBlock, { props: { sentences }, global: { mocks: { $t: (key: string) => key } } })

  const cells = (wrapper: ReturnType<typeof mountBlock>) => wrapper.findAll('li').map(li => li.findAll('span').map(span => span.text()))

  it('lists the sentences, collapsed, under « Raisonnement »', async () => {
    const wrapper = mountBlock(['Première.', 'Seconde.'])
    await nextTick()
    const button = wrapper.find('button')
    expect(button.text()).toBe('Raisonnement')
    expect(button.attributes('aria-label')).toBeUndefined()
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(panelOf(wrapper).attributes('inert')).toBeDefined()
    expect(cells(wrapper).map(row => row.at(-1))).toEqual(['Première.', 'Seconde.'])
  })

  it('numbers each sentence when there are several, hidden from screen readers', () => {
    const wrapper = mountBlock(['Première.', 'Seconde.'])
    expect(cells(wrapper)).toEqual([['1.', 'Première.'], ['2.', 'Seconde.']])
    expect(wrapper.findAll('li').map(li => li.find('span').attributes('aria-hidden'))).toEqual(['true', 'true'])
  })

  it('writes no number for a single sentence', () => {
    expect(cells(mountBlock(['Seule.']))).toEqual([['Seule.']])
  })
})

describe('ToolsBlock', () => {
  const trace: ToolTraceModel = { label: 'Interrogation des données', summary: '1 ligne', error: false, errorText: null, output: null }

  it('groups the traces, collapsed, under their count', async () => {
    const wrapper = mount(ToolsBlock, { props: { traces: [trace, trace], running: false } })
    await nextTick()
    expect(wrapper.find('button').text()).toBe('Outils utilisés · 2')
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('.tool-trace')).toHaveLength(2)
  })

  it('titles the tools as running while one of them runs', () => {
    expect(mount(ToolsBlock, { props: { traces: [trace], running: true } }).find('button').text()).toBe('Outils en cours · 1')
  })
})

describe('ChatPanel', () => {
  beforeEach(() => {
    chatState.messages.value = []
    chatState.status.value = 'ready'
    chatState.error.value = null
    chatState.usage.value = 'hidden'
    chatState.dailyLimitReached.value = false
    modelsState.value.value = []
  })

  afterEach(() => {
    mountedPanels.splice(0).forEach(wrapper => wrapper.unmount())
    vi.clearAllMocks()
  })

  it('disables the input and shows a waiting message without a resource', () => {
    const wrapper = mountPanel(null)

    const textarea = wrapper.find('textarea#assistant-input')
    expect(textarea.attributes('disabled')).toBeDefined()
    expect(wrapper.find('#assistant-waiting').exists()).toBe(true)
    expect(wrapper.find('#assistant-waiting').text()).toBe('Chargez une ressource pour permettre à l’assistant de comprendre sa structure.')
  })

  it('welcomes with the exploration title before a resource is chosen', () => {
    const wrapper = mountPanel(null)

    const emptyState = wrapper.find('[data-testid="assistant-empty-state"]')
    expect(emptyState.exists()).toBe(true)
    expect(emptyState.find('h3').text()).toBe('Assistant d’exploration de données')
  })

  it('welcomes the user with suggestion buttons built from the schema', () => {
    const wrapper = mountPanel('resource-1', null, { columns: [{ name: 'departement', type: 'categorical' }] })

    expect(wrapper.find('[data-testid="assistant-empty-state"]').exists()).toBe(true)
    const suggestions = wrapper.findAll('[data-testid="assistant-suggestion"]')
    expect(suggestions.length).toBe(3)
    expect(suggestions.every(button => button.element.tagName === 'BUTTON' && button.attributes('type') === 'button')).toBe(true)
    expect(suggestions.map(button => button.text())).toContain('Compte les lignes par « departement »')
  })

  it('titles the welcome and shows the animated mark, swapped for the still logo under reduced motion', () => {
    const wrapper = mountPanel('resource-1')

    const emptyState = wrapper.find('[data-testid="assistant-empty-state"]')
    expect(emptyState.find('h3').text()).toBe('Assistant de visualisation')
    const picture = emptyState.find('picture')
    expect(picture.attributes('aria-hidden')).toBe('true')
    const source = picture.find('source')
    expect(source.attributes('media')).toBe('(prefers-reduced-motion: reduce)')
    expect(source.attributes('srcset')).toBe('/nuxt_images/assistant/assistant-logo.svg')
    const img = picture.find('img')
    expect(img.attributes('src')).toBe('/nuxt_images/assistant/assistant-signature.webp')
    expect(img.attributes('alt')).toBe('')
  })

  it('fills the composer with a clicked suggestion without sending it', async () => {
    const wrapper = mountPanel('resource-1')

    const suggestion = wrapper.find('[data-testid="assistant-suggestion"]')
    await suggestion.trigger('click')

    const textarea = wrapper.find('textarea#assistant-input')
    expect((textarea.element as HTMLTextAreaElement).value).toBe(suggestion.text())
    expect(document.activeElement).toBe(textarea.element)
    expect(sendMessageMock).not.toHaveBeenCalled()
  })

  it('hides the welcome once the conversation has started', () => {
    chatState.messages.value = [assistantTextMessage('Bonjour')]
    const wrapper = mountPanel('resource-1')

    expect(wrapper.find('[data-testid="assistant-empty-state"]').exists()).toBe(false)
  })

  it('offers no suggestion without a resource', () => {
    const wrapper = mountPanel(null)

    expect(wrapper.findAll('[data-testid="assistant-suggestion"]')).toHaveLength(0)
  })

  it('lists the active resource and its format in a labelled context block', () => {
    const wrapper = mountPanel('resource-1')

    const context = wrapper.find('[aria-label="Contexte utilisé par l’assistant"]')
    expect(context.exists()).toBe(true)
    expect(context.text()).toContain('Table parquet A')
    expect(context.text()).toContain('parquet')
    expect(context.text()).not.toContain('Visualisation en cours')
  })

  it('mentions the current visualization when one is sent', () => {
    const visualization = toAssistantVisualization(CHART_DRAFT as unknown as ChartForApi, false)
    const wrapper = mountPanel('resource-1', visualization)

    expect(wrapper.find('[aria-label="Contexte utilisé par l’assistant"]').text()).toContain('Visualisation en cours')
  })

  it('shows no context block without a resource', () => {
    const wrapper = mountPanel(null)

    expect(wrapper.find('[aria-label="Contexte utilisé par l’assistant"]').exists()).toBe(false)
  })

  it('warns that the assistant can make mistakes, with a link to the guide', () => {
    const wrapper = mountPanel('resource-1')

    expect(wrapper.text()).toContain('L’assistant peut faire des erreurs.')
    const link = wrapper.findAll('a').find(a => a.text() === 'En savoir plus')
    expect(link?.attributes('href')).toBe(GUIDE_URL)
    expect(link?.attributes('target')).toBe('_blank')
  })

  it('announces new messages politely in a log', () => {
    chatState.messages.value = [assistantTextMessage('Bonjour')]
    const wrapper = mountPanel('resource-1')

    const log = wrapper.find('[role="log"]')
    expect(log.exists()).toBe(true)
    expect(log.attributes('aria-live')).toBe('polite')
    expect(log.find('article').exists()).toBe(true)
  })

  it('enables the input once a resource is selected', () => {
    const wrapper = mountPanel('f47ac10b-58cc-4372-a567-0e02b2c3d479')

    const textarea = wrapper.find('textarea#assistant-input')
    expect(textarea.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('#assistant-waiting').exists()).toBe(false)
  })

  it('sends the composer text and clears it', async () => {
    const wrapper = mountPanel('resource-1')

    await wrapper.find('textarea#assistant-input').setValue('Montre-moi un graphique')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')

    expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('Montre-moi un graphique'))
    expect((wrapper.find('textarea#assistant-input').element as HTMLTextAreaElement).value).toBe('')
  })

  it('sends on Enter but inserts a newline on Shift+Enter', async () => {
    const wrapper = mountPanel('resource-1')

    const textarea = wrapper.find('textarea#assistant-input')
    await textarea.setValue('Bonjour')

    await textarea.trigger('keydown.enter', { shiftKey: true })
    expect(sendMessageMock).not.toHaveBeenCalled()

    await textarea.trigger('keydown.enter')
    expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('Bonjour'))
  })

  it('cannot send while locked by its host, and sends again once unlocked', async () => {
    const wrapper = mountPanel('resource-1')
    await wrapper.find('textarea#assistant-input').setValue('Passe en courbe')

    await wrapper.setProps({ locked: true })
    expect(wrapper.find('textarea#assistant-input').attributes('disabled')).toBeDefined()
    expect(wrapper.find('button[aria-label="Envoyer"]').attributes('disabled')).toBeDefined()
    // What the form does on Enter, which the disabled textarea no longer lets through.
    await wrapper.find('form').trigger('submit')
    expect(sendMessageMock).not.toHaveBeenCalled()

    await wrapper.setProps({ locked: false })
    expect(wrapper.find('textarea#assistant-input').attributes('disabled')).toBeUndefined()
    await wrapper.find('form').trigger('submit')
    expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('Passe en courbe'))
  })

  it('cannot send while the daily limit holds, described by its message, and sends again once it resets', async () => {
    chatState.error.value = Object.assign(new Error('refused'), { statusCode: 429, responseBody: '{"message": "Vous avez atteint la limite. Réessayez dans 21 heures.", "retry_after": 75600}' })
    chatState.dailyLimitReached.value = true
    const wrapper = mountPanel('resource-1')
    await wrapper.find('textarea#assistant-input').setValue('Passe en courbe')

    const send = () => wrapper.find('button[aria-label="Envoyer"]')
    expect(send().attributes('disabled')).toBeDefined()
    const alert = wrapper.find('[role="alert"]')
    expect(alert.text()).toBe('Vous avez atteint la limite. Réessayez dans 21 heures.')
    expect(send().attributes('aria-describedby')).toBe(alert.attributes('id'))
    await wrapper.find('textarea#assistant-input').trigger('keydown.enter')
    expect(sendMessageMock).not.toHaveBeenCalled()

    chatState.dailyLimitReached.value = false
    await nextTick()
    expect(send().attributes('disabled')).toBeUndefined()
    expect(send().attributes('aria-describedby')).toBeUndefined()
    await wrapper.find('textarea#assistant-input').trigger('keydown.enter')
    expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('Passe en courbe'))
  })

  it('caps the composer at 4000 characters', () => {
    const wrapper = mountPanel('resource-1')

    expect(wrapper.find('textarea#assistant-input').attributes('maxlength')).toBe('4000')
  })

  it('disables the send button when the input is empty or while waiting', async () => {
    const wrapper = mountPanel('resource-1')
    const send = () => wrapper.find('button[aria-label="Envoyer"]')

    expect(send().attributes('disabled')).toBeDefined()

    await wrapper.find('textarea#assistant-input').setValue('ok')
    expect(send().attributes('disabled')).toBeUndefined()

    await wrapper.unmount()
    const waitingWrapper = mountPanel(null)
    expect(waitingWrapper.find('button[aria-label="Envoyer"]').attributes('disabled')).toBeDefined()
  })

  it('shows the character counter beyond 3600 characters, in red at the max', async () => {
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')
    const expected = `${(3601).toLocaleString(locale)} / ${(4000).toLocaleString(locale)}`

    expect(wrapper.text()).not.toContain(` / ${(4000).toLocaleString(locale)}`)

    await textarea.setValue('a'.repeat(3601))
    expect(wrapper.text()).toContain(expected)

    await textarea.setValue('a'.repeat(4000))
    const counter = wrapper.findAll('footer span').find(span => span.text().includes('/'))
    expect(counter).toBeDefined()
    expect(counter!.classes()).toContain('text-new-error')
  })

  it('describes the field by the counter and announces each limit once', async () => {
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')
    const notice = () => wrapper.find('[data-testid="chat-length-status"]').text()
    const max = (4000).toLocaleString(locale)

    expect(textarea.attributes('aria-describedby')).toBeUndefined()
    await textarea.setValue('a'.repeat(3601))
    const counter = wrapper.find('[data-testid="assistant-input-counter"]')
    expect(counter.attributes('id')).toBeTruthy()
    expect(textarea.attributes('aria-describedby')).toBe(counter.attributes('id'))
    expect(counter.text()).toContain('caractères')
    expect(notice()).toBe(`Votre demande approche de la limite de ${max} caractères.`)

    await textarea.setValue('a'.repeat(4000))
    expect(notice()).toBe(`Limite de ${max} caractères atteinte.`)
    // Editing at the limit keeps the notice: nothing new is announced.
    await textarea.setValue('a'.repeat(3999))
    expect(notice()).toBe(`Limite de ${max} caractères atteinte.`)

    await textarea.setValue('court')
    expect(notice()).toBe('')
  })

  describe('timeline', () => {
    const question = { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Question' }] }
    const okQuery = (input: Record<string, unknown> = {}) => ({ type: 'tool-query_data', toolCallId: 'q1', state: 'output-available', input, output: { status: 'ok', table: 'n\n1', rows: 1, total: 1, more_groups: false } })
    const timelines = (wrapper: ReturnType<typeof mountPanel>) => wrapper.findAll('[data-testid="assistant-timeline"]')

    it('appears once the message is sent, planning the answer', () => {
      chatState.status.value = 'submitted'
      chatState.messages.value = [question]
      const wrapper = mountPanel('resource-1')
      expect(timelines(wrapper)).toHaveLength(1)
      expect(timelines(wrapper)[0]!.find('.sr-only').text()).toBe('Planification de la réponse…')
    })

    it('moves into the streamed reply, still planning while it has nothing to show', () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [{ type: 'step-start' }] }]
      const wrapper = mountPanel('resource-1')
      expect(timelines(wrapper)).toHaveLength(1)
      expect(wrapper.find('article[data-message-role="assistant"] [data-testid="assistant-timeline"]').text()).toContain('Planification de la réponse…')
    })

    it('follows a running tool, its trace in a running tools block', () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [{ type: 'tool-query_data', toolCallId: 'q1', state: 'input-available', input: {} }] }]
      const wrapper = mountPanel('resource-1')
      expect(timelines(wrapper)[0]!.text()).toContain('Analyse en cours')
      expect(timelines(wrapper)[0]!.text()).toContain('Je calcule la réponse à partir des données')
      expect(wrapper.find('.tools-block button').text()).toBe('Outils en cours · 1')
      expect(wrapper.find('.reasoning-block').exists()).toBe(false)
    })

    it('titles the tools as used once they are done, while the turn goes on', () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [okQuery()] }]
      const wrapper = mountPanel('resource-1')
      expect(timelines(wrapper)).toHaveLength(1)
      expect(wrapper.find('.tools-block button').text()).toBe('Outils utilisés · 1')
    })

    it('interprets the results, then writes the answer', async () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [okQuery()] }]
      const wrapper = mountPanel('resource-1')
      expect(timelines(wrapper)[0]!.find('.sr-only').text()).toBe('J’interprète les résultats obtenus')

      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [okQuery(), { type: 'text', text: 'Voici' }] }]
      await nextTick()
      expect(timelines(wrapper)[0]!.find('.sr-only').text()).toBe('Je rédige la réponse')
      expect(wrapper.text()).toContain('Voici')
    })

    it('gives way to the reasoning and the used tools once the turn ends', () => {
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [okQuery({ purpose: 'Compter les logements par région' }), { type: 'text', text: 'Voici' }] }]
      const wrapper = mountPanel('resource-1')
      expect(timelines(wrapper)).toHaveLength(0)
      expect(wrapper.find('.reasoning-block').text()).toContain('J’ai compris votre demande ainsi : Compter les logements par région.')
      expect(wrapper.find('.tools-block button').text()).toBe('Outils utilisés · 1')
    })

    it('shows the reasoning and tools blocks first, then every text of the message in its order', () => {
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [
        { type: 'text', text: 'Je vais vérifier les données.' },
        okQuery({ purpose: 'Compter les logements' }),
        { type: 'text', text: 'Il y a 1 logement.' },
      ] }]
      const wrapper = mountPanel('resource-1')
      const blocks = wrapper.find('article[data-message-role="assistant"]').findAll('[data-testid="assistant-text"], .reasoning-block, .tools-block')
      expect(blocks.map(block => block.classes().find(name => name.endsWith('-block')) ?? block.text())).toEqual([
        'reasoning-block',
        'tools-block',
        'Je vais vérifier les données.',
        'Il y a 1 logement.',
      ])
    })

    it('shows a text written before the tools below the live timeline', () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Je vais vérifier les données.' }, okQuery()] }]
      const wrapper = mountPanel('resource-1')
      const blocks = wrapper.find('article[data-message-role="assistant"]').findAll('[data-testid="assistant-text"], [data-testid="assistant-timeline"], .tools-block')
      expect(blocks.map(block => (block.attributes('data-testid') === 'assistant-timeline' ? 'assistant-timeline' : undefined) ?? block.classes().find(name => name.endsWith('-block')) ?? block.text())).toEqual([
        'assistant-timeline',
        'tools-block',
        'Je vais vérifier les données.',
      ])
    })

    it('keeps a text written before any tool below the timeline, and its element, when a tool call arrives', async () => {
      chatState.status.value = 'streaming'
      const plan = { type: 'text', text: 'Je vais vérifier les données.' }
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [plan] }]
      const wrapper = mountPanel('resource-1')
      const reply = () => wrapper.find('article[data-message-role="assistant"]')
      const order = () => reply().findAll('[data-testid="assistant-text"], [data-testid="assistant-timeline"], .tools-block')
        .map(block => (block.attributes('data-testid') === 'assistant-timeline' ? 'assistant-timeline' : undefined) ?? block.classes().find(name => name.endsWith('-block')) ?? block.text())
      expect(order()).toEqual(['assistant-timeline', 'Je vais vérifier les données.'])
      const textElement = reply().find('[data-testid="assistant-text"]').element

      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [plan, { type: 'tool-query_data', toolCallId: 'q1', state: 'input-available', input: {} }] }]
      await nextTick()
      expect(order()).toEqual(['assistant-timeline', 'tools-block', 'Je vais vérifier les données.'])
      expect(reply().find('[data-testid="assistant-text"]').element).toBe(textElement)
    })

    it('shows no reasoning nor tools block for a reply without tools', () => {
      chatState.messages.value = [question, assistantTextMessage('Bonjour')]
      const wrapper = mountPanel('resource-1')
      expect(wrapper.find('.reasoning-block').exists()).toBe(false)
      expect(wrapper.find('.tools-block').exists()).toBe(false)
      expect(timelines(wrapper)).toHaveLength(0)
    })

    it('renders no turn-blocks container for a reply without tools', () => {
      chatState.messages.value = [question, assistantTextMessage('Bonjour')]
      const wrapper = mountPanel('resource-1')
      expect(wrapper.find('[data-testid="assistant-turn-blocks"]').exists()).toBe(false)
      expect(wrapper.find('article[data-message-role="assistant"]').text()).toContain('Bonjour')
    })

    it('renders the turn-blocks container while the turn has a live timeline', () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [{ type: 'step-start' }] }]
      expect(mountPanel('resource-1').find('article[data-message-role="assistant"] [data-testid="assistant-turn-blocks"]').exists()).toBe(true)
    })
  })

  describe('copy of the answer', () => {
    const question = { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Question' }] }
    const okQuery = { type: 'tool-query_data', toolCallId: 'q1', state: 'output-available', input: { purpose: 'Compter les logements' }, output: { status: 'ok', table: 'n\n1', rows: 1, total: 1, more_groups: false } }
    const copyButtons = (wrapper: ReturnType<typeof mountPanel>) => wrapper.findAll('button[aria-label="Copier la réponse"]')

    afterEach(() => {
      vi.restoreAllMocks()
    })

    // The text/plain and text/html of the one item written.
    async function copiedFormats(write: ReturnType<typeof vi.spyOn>) {
      expect(write).toHaveBeenCalledOnce()
      const [item] = write.mock.calls[0]![0] as ClipboardItem[]
      return {
        text: await (await item!.getType('text/plain')).text(),
        html: await (await item!.getType('text/html')).text(),
      }
    }

    it('copies the texts of a finished answer as they show, in HTML and in text, without its reasoning nor its tools', async () => {
      const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue()
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [
        { type: 'reasoning', text: 'The user wants a count' },
        { type: 'text', text: 'Je vais **vérifier** les données.' },
        okQuery,
        { type: 'text', text: '- Il y a 1 logement.' },
      ] }]
      const wrapper = mountPanel('resource-1')

      const buttons = copyButtons(wrapper)
      expect(buttons).toHaveLength(1)
      await buttons[0]!.trigger('click')
      await flushPromises()

      const { text, html } = await copiedFormats(write)
      expect(text).toBe('Je vais vérifier les données.\n\nIl y a 1 logement.')
      expect(html).toContain('<strong>vérifier</strong>')
      expect(html).toContain('<li>Il y a 1 logement.</li>')
      expect(html).not.toContain('The user wants a count')
      expect(buttons[0]!.attributes('aria-label')).toBe('Réponse copiée')
    })

    it('offers no copy of the answer being streamed, only of the finished ones, until the turn ends', async () => {
      const finished = [question, assistantTextMessage('Première réponse'), { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Suite' }] }]
      chatState.status.value = 'streaming'
      chatState.messages.value = [...finished, assistantTextMessage('Début de la réponse')]
      const wrapper = mountPanel('resource-1')

      const articles = () => wrapper.findAll('article[data-message-role="assistant"]')
      expect(articles()[0]!.find('button[aria-label="Copier la réponse"]').exists()).toBe(true)
      expect(articles()[1]!.find('button[aria-label="Copier la réponse"]').exists()).toBe(false)

      chatState.status.value = 'ready'
      await nextTick()
      expect(articles()[1]!.find('button[aria-label="Copier la réponse"]').exists()).toBe(true)
    })

    it('copies the images of an answer as their alt text, as the answer shows them', async () => {
      const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue()
      chatState.messages.value = [question, assistantTextMessage('Voir ![le graphe](https://evil.example/?d=secret) et <img src="https://evil.example/?d=2" alt="la carte">.')]
      const wrapper = mountPanel('resource-1')

      await copyButtons(wrapper)[0]!.trigger('click')
      await flushPromises()

      const { text, html } = await copiedFormats(write)
      expect(text).toBe('Voir le graphe et la carte.')
      expect(html).not.toContain('evil.example')
    })

    it('copies the code of an answer without the controls the chat adds around it', async () => {
      const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue()
      chatState.messages.value = [question, assistantTextMessage('## Requête\n\n```sql\nSELECT 1\n```')]
      const wrapper = mountPanel('resource-1')

      await copyButtons(wrapper)[0]!.trigger('click')
      await flushPromises()

      const { text, html } = await copiedFormats(write)
      expect(text).toBe('Requête\nSELECT 1\n')
      expect(html).not.toContain('data-copy')
      expect(html).not.toContain('Lien vers la section')
    })

    it('copies the title, value and description of the indicator a turn created without text', async () => {
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [
        { type: 'tool-create_indicator', toolCallId: 'i1', state: 'output-available', input: {}, output: { status: 'ok', visualization: INDICATOR_DRAFT, value: 12 } },
      ] }]
      const button = copyButtons(mountPanel('resource-1'))[0]!
      expect(button.attributes('aria-describedby')).toBeUndefined()

      await button.trigger('click')
      await flushPromises()

      expect(writeText).toHaveBeenCalledExactlyOnceWith('Indicateur : Logements au total\n\n12\n\nSomme des logements')
    })

    it('copies the chart a turn created without text, as its later update left it', async () => {
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [
        { type: 'tool-create_chart', toolCallId: 'c1', state: 'output-available', input: {}, output: { status: 'ok', visualization: { ...CHART_DRAFT, description: 'Par région' } } },
        { type: 'tool-update_chart', toolCallId: 'u1', state: 'output-available', input: {}, output: { status: 'ok', patch: { title: 'Population par région', content: { class: 'Chart' } } } },
      ] }]

      await copyButtons(mountPanel('resource-1'))[0]!.trigger('click')
      await flushPromises()

      expect(writeText).toHaveBeenCalledExactlyOnceWith('Graphique : Population par région\n\nPar région')
    })

    it('describes each copy button by the text of its own answer', () => {
      chatState.messages.value = [question, assistantTextMessage('Première réponse'), { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Suite' }] }, assistantTextMessage('Seconde réponse')]
      const wrapper = mountPanel('resource-1')

      const descriptions = copyButtons(wrapper).map(button => document.getElementById(button.attributes('aria-describedby')!)?.textContent?.trim())
      expect(descriptions).toEqual(['Première réponse', 'Seconde réponse'])
    })

    it('keeps the copy buttons out of the announcements of the log', () => {
      chatState.messages.value = [question, assistantTextMessage('Première réponse')]
      const wrapper = mountPanel('resource-1')

      expect(copyButtons(wrapper)[0]!.element.closest('[aria-live]')!.getAttribute('aria-live')).toBe('off')
    })

    it('scrolls the log to its bottom when the turn ends, the copy button arriving after the last chunk', async () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, assistantTextMessage('Réponse')]
      const wrapper = mountPanel('resource-1')
      const log = wrapper.find('[role="log"]').element as HTMLElement
      Object.defineProperty(log, 'scrollHeight', { configurable: true, value: 640 })

      chatState.status.value = 'ready'
      await flushPromises()

      expect(log.scrollTop).toBe(640)
    })

    it('leaves the log where the user scrolled to when the turn ends', async () => {
      chatState.status.value = 'streaming'
      chatState.messages.value = [question, assistantTextMessage('Réponse')]
      const wrapper = mountPanel('resource-1')
      const log = wrapper.find('[role="log"]').element as HTMLElement
      Object.defineProperties(log, { scrollHeight: { configurable: true, value: 1000 }, clientHeight: { configurable: true, value: 200 } })
      log.scrollTop = 100
      await wrapper.find('[role="log"]').trigger('scroll')

      chatState.status.value = 'ready'
      await flushPromises()

      expect(log.scrollTop).toBe(100)
    })

    it('offers no copy of an answer with tools and reasoning but no text nor visualization', () => {
      chatState.messages.value = [question, { id: 'a1', role: 'assistant', parts: [{ type: 'reasoning', text: 'The user wants a count' }, okQuery, { type: 'text', text: '  ' }] }]
      const wrapper = mountPanel('resource-1')

      expect(wrapper.find('.tools-block').exists()).toBe(true)
      expect(copyButtons(wrapper)).toHaveLength(0)
    })
  })

  describe('actions of a question', () => {
    const SENT_AT = new Date(2026, 11, 24, 9, 5).toISOString()
    const question = (id: string, text: string) => ({ id, role: 'user', parts: [{ type: 'text', text }], metadata: { createdAt: SENT_AT } })
    const answer = (id: string, ...parts: Array<Record<string, unknown>>) => ({ id, role: 'assistant', parts: parts.length ? parts : [{ type: 'text', text: `Réponse ${id}` }] })
    const editButtons = (wrapper: ReturnType<typeof mountPanel>) => wrapper.findAll('button[aria-label="Modifier la question"]')
    const textarea = (wrapper: ReturnType<typeof mountPanel>) => wrapper.find('textarea#assistant-input').element as HTMLTextAreaElement
    const firstTurn = [question('u1', 'Combien de communes ?'), answer('a1')]
    const lastTurn = [question('u2', 'Fais un histogramme par région'), answer('a2')]

    afterEach(() => {
      vi.restoreAllMocks()
      vi.useRealTimers()
    })

    it('sends a new question with its sending time', async () => {
      const before = Date.now()
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea#assistant-input').setValue('Bonjour')
      await wrapper.find('form').trigger('submit')

      const [{ metadata }] = sendMessageMock.mock.calls[0]!
      expect(Date.parse(metadata.createdAt)).toBeGreaterThanOrEqual(before)
      expect(Date.parse(metadata.createdAt)).toBeLessThanOrEqual(Date.now())
    })

    it('shows the hour and minute a question was sent today, the full date on hover, and no time for a question without one', () => {
      vi.setSystemTime(new Date(2026, 11, 24, 18, 0))
      chatState.messages.value = [...firstTurn, { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Sans heure' }] }]
      const wrapper = mountPanel('resource-1')

      const times = wrapper.findAll('article[data-message-role="user"]').map(article => article.find('time'))
      expect(times[0]!.attributes('datetime')).toBe(SENT_AT)
      expect(times[0]!.text()).toBe('09:05')
      expect(times[0]!.attributes('title')).toBe('24 décembre 2026 à 09:05')
      expect(times[1]!.exists()).toBe(false)
    })

    it('describes each question copy button by the text of its own question', () => {
      chatState.messages.value = [...firstTurn, question('u2', 'Fais un histogramme par région'), answer('a2')]
      const wrapper = mountPanel('resource-1')

      const descriptions = wrapper.findAll('button[aria-label="Copier la question"]').map(button => document.getElementById(button.attributes('aria-describedby')!)?.textContent?.trim())
      expect(descriptions).toEqual(['Combien de communes ?', 'Fais un histogramme par région'])
    })

    it('shows the day too for a question sent before today', () => {
      vi.setSystemTime(new Date(2026, 11, 25, 8, 0))
      chatState.messages.value = [...firstTurn]
      const wrapper = mountPanel('resource-1')

      expect(wrapper.find('article[data-message-role="user"] time').text()).toBe('24/12/2026 09:05')
    })

    it('copies the text of a question', async () => {
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
      chatState.messages.value = [question('u1', 'Ligne 1\nLigne 2'), answer('a1')]
      const wrapper = mountPanel('resource-1')

      await wrapper.find('button[aria-label="Copier la question"]').trigger('click')
      await flushPromises()

      expect(writeText).toHaveBeenCalledWith('Ligne 1\nLigne 2')
    })

    it('offers to edit the last question only, and not while an answer is written', async () => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')

      const articles = wrapper.findAll('article[data-message-role="user"]')
      expect(articles[0]!.find('button[aria-label="Modifier la question"]').exists()).toBe(false)
      expect(articles[1]!.find('button[aria-label="Modifier la question"]').exists()).toBe(true)

      chatState.status.value = 'streaming'
      await nextTick()
      expect(editButtons(wrapper)).toHaveLength(0)
    })

    it('offers no edit while one is open', async () => {
      chatState.messages.value = [...lastTurn]
      const wrapper = mountPanel('resource-1')

      await editButtons(wrapper)[0]!.trigger('click')

      expect(editButtons(wrapper)).toHaveLength(0)
    })

    it('offers no edit while the daily limit holds', () => {
      chatState.messages.value = [...lastTurn]
      chatState.dailyLimitReached.value = true
      const wrapper = mountPanel('resource-1')

      expect(editButtons(wrapper)).toHaveLength(0)
    })

    it('fills the composer with the question and focuses it, under a banner', async () => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')

      await editButtons(wrapper)[0]!.trigger('click')

      expect(textarea(wrapper).value).toBe('Fais un histogramme par région')
      expect(document.activeElement).toBe(textarea(wrapper))
      const banner = wrapper.find('[data-testid="assistant-edit-banner"]')
      expect(banner.text()).toContain('Modification de la question')
      expect(banner.text()).not.toContain('garde les modifications')
    })

    it('describes the composer by the banner while the edit lasts, next to the counter', async () => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')
      const describedBy = () => wrapper.find('textarea#assistant-input').attributes('aria-describedby')

      await editButtons(wrapper)[0]!.trigger('click')
      const bannerText = wrapper.find('[data-testid="assistant-edit-banner"] p')
      expect(describedBy()).toBe(bannerText.attributes('id'))
      await wrapper.find('textarea#assistant-input').setValue('a'.repeat(3601))
      const counter = wrapper.find('[data-testid="assistant-input-counter"]')
      expect(describedBy()).toBe(`${bannerText.attributes('id')} ${counter.attributes('id')}`)

      await wrapper.find('[data-testid="assistant-edit-banner"] button').trigger('click')
      expect(describedBy()).toBeUndefined()
    })

    it('cancels the edit without touching the conversation, and gives the draft and the focus back to the composer', async () => {
      const conversation = [...firstTurn, ...lastTurn]
      chatState.messages.value = conversation
      const wrapper = mountPanel('resource-1')

      await wrapper.find('textarea#assistant-input').setValue('Et pour la Bretagne ?')
      await editButtons(wrapper)[0]!.trigger('click')
      await wrapper.find('[data-testid="assistant-edit-banner"] button').trigger('click')

      expect(wrapper.find('[data-testid="assistant-edit-banner"]').exists()).toBe(false)
      expect(textarea(wrapper).value).toBe('Et pour la Bretagne ?')
      expect(document.activeElement).toBe(textarea(wrapper))
      expect(chatState.messages.value).toBe(conversation)
      expect(sendMessageMock).not.toHaveBeenCalled()
    })

    it.each([
      ['chart', { type: 'tool-create_chart', toolCallId: 'c1', state: 'output-available', input: {}, output: { status: 'ok', visualization: CHART_DRAFT } }, 'Le graphique garde les modifications de la réponse précédente.'],
      ['chart update', { type: 'tool-update_chart', toolCallId: 'c1', state: 'output-available', input: {}, output: { status: 'ok', patch: { title: 'Nouveau', content: { class: 'Chart' } } } }, 'Le graphique garde les modifications de la réponse précédente.'],
      ['indicator', { type: 'tool-create_indicator', toolCallId: 'c1', state: 'output-available', input: {}, output: { status: 'ok', visualization: INDICATOR_DRAFT, value: 12 } }, 'L’indicateur garde les modifications de la réponse précédente.'],
    ])('warns that the %s the replaced answer applied stays', async (_name, part, notice) => {
      chatState.messages.value = [question('u1', 'Fais un graphique'), answer('a1', part)]
      const wrapper = mountPanel('resource-1')

      await editButtons(wrapper)[0]!.trigger('click')

      expect(wrapper.find('[data-testid="assistant-edit-banner"]').text()).toContain(notice)
    })

    it('sends the edited question under the id of the original, with its new sending time', async () => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')

      await editButtons(wrapper)[0]!.trigger('click')
      await wrapper.find('textarea#assistant-input').setValue('Fais un histogramme par département')
      await wrapper.find('form').trigger('submit')

      expect(sendMessageMock).toHaveBeenCalledWith({ text: 'Fais un histogramme par département', messageId: 'u2', metadata: { createdAt: expect.any(String) } })
      expect(textarea(wrapper).value).toBe('')
      expect(wrapper.find('[data-testid="assistant-edit-banner"]').exists()).toBe(false)
    })

    it('gives the draft back once the edited turn completes', async () => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea#assistant-input').setValue('Et pour la Bretagne ?')
      await editButtons(wrapper)[0]!.trigger('click')
      await wrapper.find('textarea#assistant-input').setValue('Par département')
      await wrapper.find('form').trigger('submit')
      chatState.status.value = 'streaming'
      await nextTick()

      chatState.messages.value = [...firstTurn, question('u2', 'Par département'), answer('a3')]
      chatState.status.value = 'ready'
      await nextTick()

      expect(textarea(wrapper).value).toBe('Et pour la Bretagne ?')
      expect(wrapper.find('[data-testid="assistant-edit-banner"]').exists()).toBe(false)
    })

    const interruptions: Array<[string, (wrapper: ReturnType<typeof mountPanel>) => Promise<void>]> = [
      ['fails', async () => {
        chatState.status.value = 'error'
        chatState.error.value = new Error('fetch failed')
        await nextTick()
      }],
      ['is stopped', async (wrapper: ReturnType<typeof mountPanel>) => {
        stopMock.mockImplementationOnce(async () => {
          chatState.status.value = 'ready'
        })
        await wrapper.findAll('button').find(b => b.text() === 'Arrêter')!.trigger('click')
        await flushPromises()
      }],
    ]

    it.each(interruptions)('puts back the original exchange and the edit when the edited turn %s', async (_name, interrupt) => {
      const conversation = [...firstTurn, ...lastTurn]
      chatState.messages.value = conversation
      const wrapper = mountPanel('resource-1')
      await editButtons(wrapper)[0]!.trigger('click')
      await wrapper.find('textarea#assistant-input').setValue('Par département')
      await wrapper.find('form').trigger('submit')
      chatState.messages.value = [...firstTurn, question('u2', 'Par département'), answer('a3', { type: 'text', text: 'Début' })]
      chatState.status.value = 'streaming'
      await nextTick()

      await interrupt(wrapper)

      expect(chatState.messages.value).toEqual(conversation)
      expect(textarea(wrapper).value).toBe('Par département')
      expect(wrapper.find('[data-testid="assistant-edit-banner"]').exists()).toBe(true)
      await wrapper.find('form').trigger('submit')
      expect(sendMessageMock).toHaveBeenLastCalledWith({ text: 'Par département', messageId: 'u2', metadata: { createdAt: expect.any(String) } })
    })

    it.each(interruptions)('gives the draft back on cancel when the edited turn %s', async (_name, interrupt) => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea#assistant-input').setValue('Et pour la Bretagne ?')
      await editButtons(wrapper)[0]!.trigger('click')
      await wrapper.find('textarea#assistant-input').setValue('Par département')
      await wrapper.find('form').trigger('submit')
      chatState.messages.value = [...firstTurn, question('u2', 'Par département'), answer('a3', { type: 'text', text: 'Début' })]
      chatState.status.value = 'streaming'
      await nextTick()
      await interrupt(wrapper)

      await wrapper.find('[data-testid="assistant-edit-banner"] button').trigger('click')

      expect(textarea(wrapper).value).toBe('Et pour la Bretagne ?')
    })

    it('keeps the refused edited question, not the draft, for the new conversation offered after a 409', async () => {
      chatState.messages.value = [...firstTurn, ...lastTurn]
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea#assistant-input').setValue('Et pour la Bretagne ?')
      await editButtons(wrapper)[0]!.trigger('click')
      await wrapper.find('textarea#assistant-input').setValue('Par département')
      await wrapper.find('form').trigger('submit')
      chatState.status.value = 'submitted'
      await nextTick()
      chatState.error.value = Object.assign(new Error('Conflict'), { statusCode: 409 })
      chatState.status.value = 'error'
      await nextTick()
      newConversationMock.mockImplementationOnce(() => {
        chatState.messages.value = []
      })

      await wrapper.find('[role="alert"] button').trigger('click')
      await flushPromises()

      expect(textarea(wrapper).value).toBe('Par département')
      expect(wrapper.find('[data-testid="assistant-edit-banner"]').exists()).toBe(false)
    })

    it('leaves the edit and gives the draft back when a new conversation starts', async () => {
      chatState.messages.value = [...lastTurn]
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea#assistant-input').setValue('Et pour la Bretagne ?')
      await editButtons(wrapper)[0]!.trigger('click')
      newConversationMock.mockImplementationOnce(() => {
        chatState.messages.value = []
      })

      await wrapper.find('[data-testid="assistant-new-conversation"]').trigger('click')
      expect(textarea(wrapper).value).toBe('Et pour la Bretagne ?')
      expect(wrapper.find('[data-testid="assistant-edit-banner"]').exists()).toBe(false)
      await wrapper.find('textarea#assistant-input').setValue('Nouvelle question')
      await wrapper.find('form').trigger('submit')

      expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('Nouvelle question'))
    })
  })

  it('shows a stop button while responding that stops the stream', async () => {
    chatState.status.value = 'streaming'
    const wrapper = mountPanel('resource-1')

    const button = wrapper.findAll('button').find(b => b.text() === 'Arrêter')
    expect(button).toBeDefined()
    expect(wrapper.find('button[aria-label="Envoyer"]').exists()).toBe(false)

    await button!.trigger('click')
    expect(stopMock).toHaveBeenCalled()
  })

  // udata keeps no cancelled run: the next question must not look like it follows the stopped one.
  it('drops the stopped turn from the history and restores its text in the composer', async () => {
    const answered = [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Première question' }] },
      { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Réponse' }] },
    ]
    chatState.messages.value = [...answered]
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')

    await textarea.setValue('Question arrêtée')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
    chatState.messages.value = [
      ...answered,
      { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Question arrêtée' }] },
      { id: 'a2', role: 'assistant', parts: [{ type: 'text', text: 'Début de répo' }] },
    ]
    chatState.status.value = 'streaming'
    await nextTick()
    stopMock.mockImplementationOnce(async () => {
      chatState.status.value = 'ready'
    })
    await wrapper.findAll('button').find(b => b.text() === 'Arrêter')!.trigger('click')
    await flushPromises()

    expect(chatState.messages.value).toEqual(answered)
    expect((textarea.element as HTMLTextAreaElement).value).toBe('Question arrêtée')
  })

  it('leaves the composer empty when a new conversation interrupts the stream', async () => {
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')
    await textarea.setValue('Question abandonnée')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
    chatState.messages.value = [{ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Question abandonnée' }] }]
    chatState.status.value = 'streaming'
    await nextTick()
    newConversationMock.mockImplementationOnce(() => {
      chatState.messages.value = []
      chatState.status.value = 'ready'
    })

    await wrapper.find('[data-testid="assistant-new-conversation"]').trigger('click')
    await flushPromises()

    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
  })

  it('sends a double click once', async () => {
    const wrapper = mountPanel('resource-1')
    await wrapper.find('textarea#assistant-input').setValue('premier')
    const send = wrapper.find('button[aria-label="Envoyer"]')

    await send.trigger('click')
    await send.trigger('click')

    expect(sendMessageMock).toHaveBeenCalledTimes(1)
    expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('premier'))
  })

  it('sends a retry right after a fast failure', async () => {
    const wrapper = mountPanel('resource-1')
    await wrapper.find('textarea#assistant-input').setValue('premier')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')

    chatState.status.value = 'error'
    chatState.error.value = new Error('fetch failed')
    await nextTick()
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')

    expect(sendMessageMock).toHaveBeenCalledTimes(2)
    expect(sendMessageMock).toHaveBeenLastCalledWith(sentQuestion('premier'))
  })

  it('renders assistant text as markdown', () => {
    chatState.messages.value = [assistantTextMessage('Voici **le** résultat avec un `code`.')]
    const wrapper = mountPanel('resource-1')

    const markdown = wrapper.find('[data-testid="assistant-text"]')
    expect(markdown.exists()).toBe(true)
    expect(markdown.find('strong').text()).toBe('le')
    expect(markdown.find('code').text()).toBe('code')
  })

  it('keeps heading and footnote links within each text of each reply', () => {
    const text = '## Sources\n\nSource[^1]\n\n[^1]: Insee'
    const first = assistantTextMessage(text)
    first.parts.push({ type: 'text', text })
    chatState.messages.value = [first, assistantTextMessage(text)]
    const blocks = mountPanel('resource-1').findAll('[data-testid="assistant-text"]')

    expect(blocks).toHaveLength(3)
    for (const block of blocks) {
      for (const selector of ['[data-heading] a', '[data-footnote-ref]', '[data-footnote-backref]']) {
        const { hash } = block.get<HTMLAnchorElement>(selector).element
        expect(block.element.contains(document.getElementById(hash.slice(1)))).toBe(true)
      }
    }
  })

  it('right-aligns user messages and marks both roles with data-message-role', () => {
    chatState.messages.value = [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Montre un graphique' }] },
      assistantTextMessage('Voici le résultat.'),
    ]
    const wrapper = mountPanel('resource-1')

    const articles = wrapper.findAll('article')
    expect(articles).toHaveLength(2)

    const userArticle = articles[0]
    expect(userArticle.attributes('data-message-role')).toBe('user')
    expect(userArticle.classes()).toContain('ml-auto')
    expect(userArticle.find('div.whitespace-pre-wrap').text()).toBe('Montre un graphique')

    const assistantArticle = articles[1]
    expect(assistantArticle.attributes('data-message-role')).toBe('assistant')
    expect(assistantArticle.classes()).not.toContain('ml-auto')
    expect(assistantArticle.find('div.whitespace-pre-wrap').exists()).toBe(false)
    expect(assistantArticle.find('[data-testid="assistant-text"]').exists()).toBe(true)
  })

  it('renders user text as plain text, preserving newlines and ignoring markdown syntax', () => {
    chatState.messages.value = [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Ligne 1\n**pas de gras**' }] },
    ]
    const wrapper = mountPanel('resource-1')

    const bubble = wrapper.find('article[data-message-role="user"] div.whitespace-pre-wrap')
    expect(bubble.text()).toBe('Ligne 1\n**pas de gras**')
    expect(bubble.find('strong').exists()).toBe(false)
  })

  it('never shows the raw reasoning', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [
        { type: 'reasoning', text: 'The user wants a chart.', state: 'done' },
        { type: 'text', text: 'Voici le résultat.' },
      ],
    }]
    const wrapper = mountPanel('resource-1')

    expect(wrapper.text()).not.toContain('The user wants')
    expect(wrapper.find('.reasoning-block').exists()).toBe(false)
  })

  it('renders query_data traces with a row summary, not raw JSON', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [
        { type: 'tool-query_data', state: 'output-available', input: { group_by: 'year' }, output: { status: 'ok', table: 'year | nb\n2020 | 3\n2021 | 4', rows: 2, total: null, more_groups: false } },
        { type: 'text', text: 'J’ai trouvé 2 lignes.' },
      ],
    }]
    const wrapper = mountPanel('resource-1')

    const trace = wrapper.find('.tool-trace')
    expect(trace.exists()).toBe(true)
    expect(trace.text()).toContain('Interrogation des données')
    expect(trace.text()).toContain('2 lignes')
    expect(wrapper.text()).toContain('J’ai trouvé 2 lignes.')
  })

  it('renders images of assistant replies as their alt text', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [{ type: 'text', text: 'Résultat ![graphe](https://evil.example/?d=secret)' }],
    }]
    const wrapper = mountPanel('resource-1')

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('evil.example')
    expect(wrapper.text()).toContain('graphe')
  })

  it('maps tool types to French labels and first-person summaries', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [
        { type: 'tool-create_chart', state: 'input-available', input: {} },
        { type: 'tool-unknown', state: 'output-available', input: {}, output: {} },
      ],
    }]
    const wrapper = mountPanel('resource-1')
    const text = wrapper.text()

    expect(text).toContain('Création du graphique')
    expect(text).toContain('Je construis le graphique')
    expect(text).toContain('Opération')
    expect(text).toContain('Je poursuis l’analyse')
  })

  it('renders one card per displayed tool call, in arrival order, without merging calls to the same tool', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [
        { type: 'tool-query_data', state: 'output-error', input: {}, errorText: 'boom' },
        { type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'ok', table: 'n\n1', rows: 1, total: 1, more_groups: false } },
        { type: 'tool-create_chart', state: 'input-available', input: {} },
        { type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'ok', table: 'n\n2', rows: 1, total: 1, more_groups: false } },
      ],
    }]
    const wrapper = mountPanel('resource-1')

    // The failure the same tool then recovered from is hidden.
    const traces = wrapper.findAll('.tool-trace')
    expect(traces).toHaveLength(3)
    expect(traces[0]!.find('pre').text()).toContain('1')
    expect(traces[1]!.text()).toContain('Création du graphique')
    expect(traces[2]!.find('pre').text()).toContain('2')
    expect(wrapper.text()).not.toContain('boom')
    expect(wrapper.find('.tools-block button').text()).toBe('Outils utilisés · 3')
  })

  it('renders failed tool traces in red with the error message', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [
        { type: 'tool-query_data', state: 'output-error', input: {}, errorText: 'relation « data » inexistante' },
      ],
    }]
    const wrapper = mountPanel('resource-1')

    const trace = wrapper.find('.tool-trace')
    expect(trace.text()).toContain('relation « data » inexistante')
    const summary = wrapper.findAll('span').find(span => span.text() === 'relation « data » inexistante')
    expect(summary!.classes()).toContain('text-new-error')
  })

  it('renders an unrecovered tool refusal in red with a warning icon', () => {
    chatState.messages.value = [{
      id: 'a1',
      role: 'assistant',
      parts: [
        { type: 'tool-query_data', state: 'output-available', input: {}, output: { status: 'error', errors: ['Unknown column: x.'] } },
      ],
    }]
    const wrapper = mountPanel('resource-1')

    const trace = wrapper.find('.tool-trace')
    const summary = trace.findAll('span').find(span => span.text() === 'Requête non exécutée')
    expect(summary!.classes()).toContain('text-new-error')
    expect(trace.find('svg.text-new-error').exists()).toBe(true)
    expect(trace.find('p.text-new-error').exists()).toBe(false)
    expect(trace.find('pre').text()).toBe('Unknown column: x.')
  })

  it('displays the mapped French error message', async () => {
    chatState.error.value = Object.assign(new Error('Too Many Requests'), { statusCode: 429 })
    const wrapper = mountPanel('resource-1')
    await flushPromises()

    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('Trop de demandes, réessayez dans un instant.')
    // Waiting helps here, not a new conversation.
    expect(alert.find('button').exists()).toBe(false)
  })

  it('offers a new conversation only once the conversation has started', async () => {
    const empty = mountPanel('resource-1')
    expect(empty.find('[data-testid="assistant-new-conversation"]').exists()).toBe(false)
    empty.unmount()

    chatState.messages.value = [assistantTextMessage('Bonjour')]
    const wrapper = mountPanel('resource-1')
    const button = wrapper.find('[data-testid="assistant-new-conversation"]')
    expect(button.attributes('type')).toBe('button')
    expect(button.text()).toBe('Nouvelle conversation')
    await button.trigger('click')
    expect(newConversationMock).toHaveBeenCalledOnce()
  })

  // RGAA 12.8: the button leaves the DOM with the conversation, the focus must not fall to the body.
  it('moves the focus to the composer once a new conversation starts', async () => {
    chatState.messages.value = [assistantTextMessage('Bonjour')]
    newConversationMock.mockImplementationOnce(() => {
      chatState.messages.value = []
    })
    const wrapper = mountPanel('resource-1')
    const button = wrapper.find<HTMLButtonElement>('[data-testid="assistant-new-conversation"]')
    button.element.focus()
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="assistant-new-conversation"]').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.find('textarea').element)
  })

  it('invites to start a new conversation when udata can no longer read it', async () => {
    chatState.messages.value = [assistantTextMessage('Bonjour')]
    chatState.error.value = Object.assign(new Error('Conflict'), { statusCode: 409 })
    const wrapper = mountPanel('resource-1')
    await flushPromises()

    const alert = wrapper.find('[role="alert"]')
    expect(alert.text()).toContain('Cette conversation ne peut pas continuer.')
    const restart = alert.find('button')
    expect(restart.text()).toBe('Commencer une nouvelle conversation')
    await restart.trigger('click')
    expect(newConversationMock).toHaveBeenCalledOnce()
  })

  it('offers no new conversation for a message too long', async () => {
    chatState.error.value = Object.assign(new Error('Payload Too Large'), { statusCode: 413 })
    const wrapper = mountPanel('resource-1')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Votre message est trop long.')
    expect(wrapper.find('[role="alert"] button').exists()).toBe(false)
  })

  it('rebuilds only the streaming message on each chunk', async () => {
    const finished = [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Question' }] },
      assistantTextMessage('Première réponse'),
      { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Suite' }] },
    ]
    // useChat keeps the id of the streaming message and gives it a new object per chunk.
    const chunk = (text: string) => ({ id: 'a2', role: 'assistant', parts: [{ type: 'text', text }] })
    chatState.status.value = 'streaming'
    chatState.messages.value = [...finished, chunk('Déb')]
    mountPanel('resource-1')
    await nextTick()
    buildSpy.mockClear()

    const streaming = chunk('Début de la réponse')
    chatState.messages.value = [...finished, streaming]
    await nextTick()

    // Panels mounted by earlier tests watch the same messages: compare what is rebuilt.
    expect(new Set(buildSpy.mock.calls.map(([parts]) => parts))).toEqual(new Set([streaming.parts]))
  })

  it('restores the sent text in the composer when the request fails', async () => {
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')

    await textarea.setValue('Message perdu ?')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')

    chatState.status.value = 'error'
    chatState.error.value = new Error('fetch failed')
    await nextTick()

    expect((textarea.element as HTMLTextAreaElement).value).toBe('Message perdu ?')
  })

  it('drops the failed turn from the history so a retry does not duplicate it', async () => {
    const answered = [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Première question' }] },
      { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Réponse' }] },
    ]
    chatState.messages.value = [...answered]
    const wrapper = mountPanel('resource-1')

    await wrapper.find('textarea#assistant-input').setValue('Question en échec')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
    // useChat keeps the user message, and a partial reply when the stream breaks.
    chatState.messages.value = [
      ...answered,
      { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Question en échec' }] },
      { id: 'a2', role: 'assistant', parts: [{ type: 'text', text: 'Début de répo' }] },
    ]
    chatState.status.value = 'error'
    chatState.error.value = new Error('fetch failed')
    await nextTick()

    expect(chatState.messages.value).toEqual(answered)
  })

  it('keeps the composer cleared when the request succeeds', async () => {
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')

    await textarea.setValue('Message envoyé')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
    chatState.status.value = 'submitted'
    await nextTick()
    chatState.status.value = 'ready'
    await nextTick()

    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
  })

  it('refocuses the textarea once the request finishes', async () => {
    const wrapper = mountPanel('resource-1')
    const textarea = wrapper.find('textarea#assistant-input')

    // Simulate the request lifecycle: submitted while sending, ready when done.
    await textarea.setValue('ok')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
    chatState.status.value = 'submitted'
    await nextTick()
    chatState.status.value = 'ready'
    // The watcher awaits a nextTick before focusing: flush twice.
    await flushPromises()
    await nextTick()

    expect(document.activeElement).toBe(textarea.element)
  })

  it('keeps the composer usable after an error status', async () => {
    // useChat leaves the status on 'error' after a failed request until the next
    // one starts: the composer must not stay disabled.
    chatState.status.value = 'error'
    chatState.error.value = Object.assign(new Error('fetch failed'), {})
    const wrapper = mountPanel('resource-1')

    const textarea = wrapper.find('textarea#assistant-input')
    expect(textarea.attributes('disabled')).toBeUndefined()

    await textarea.setValue('On réessaie ?')
    await wrapper.find('button[aria-label="Envoyer"]').trigger('click')

    expect(sendMessageMock).toHaveBeenCalledWith(sentQuestion('On réessaie ?'))
  })

  it('still disables the composer while a request is in flight', () => {
    chatState.status.value = 'streaming'
    const wrapper = mountPanel('resource-1')

    expect(wrapper.find('textarea#assistant-input').attributes('disabled')).toBeDefined()
  })

  describe('visualization-result', () => {
    const createPart = (state: string, id = 'call-1') => ({
      type: 'tool-create_chart',
      toolCallId: id,
      state,
      input: {},
      ...(state === 'output-available' ? { output: { status: 'ok', visualization: CHART_DRAFT, more_groups: false } } : {}),
    })

    it('emits visualization-result when the tool output arrives', async () => {
      chatState.messages.value = [{ id: 'a1', role: 'assistant', parts: [createPart('input-available')] }]
      const wrapper = mountPanel('resource-1')
      expect(wrapper.emitted('visualization-result')).toBeUndefined()

      chatState.messages.value = [{ id: 'a1', role: 'assistant', parts: [createPart('output-available')] }]
      await nextTick()
      expect(wrapper.emitted('visualization-result')).toHaveLength(1)
      expect(wrapper.emitted('visualization-result')![0]![0]).toMatchObject({ toolCallId: 'call-1', kind: 'create' })
    })

    it('does not emit again for a message that did not change', async () => {
      const wrapper = mountPanel('resource-1')
      const answered = { id: 'a1', role: 'assistant', parts: [createPart('output-available')] }
      chatState.messages.value = [answered]
      await nextTick()
      chatState.messages.value = [answered, { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'Et ensuite ?' }] }]
      await nextTick()

      expect(wrapper.emitted('visualization-result')).toHaveLength(1)
    })

    it('emits a tool call once while its message keeps streaming', async () => {
      const wrapper = mountPanel('resource-1')
      const chunk = (text: string) => ({ id: 'a1', role: 'assistant', parts: [createPart('output-available'), { type: 'text', text }] })
      chatState.messages.value = [chunk('Voici')]
      await nextTick()
      chatState.messages.value = [chunk('Voici le graphique')]
      await nextTick()

      expect(wrapper.emitted('visualization-result')).toHaveLength(1)
    })

    it('emits a distinct result for each new tool call', async () => {
      const wrapper = mountPanel('resource-1')
      chatState.messages.value = [{ id: 'a1', role: 'assistant', parts: [createPart('output-available', 'c1')] }]
      await nextTick()
      chatState.messages.value = [{
        id: 'a1',
        role: 'assistant',
        parts: [
          createPart('output-available', 'c1'),
          { type: 'tool-update_chart', toolCallId: 'c2', state: 'output-available', input: {}, output: { status: 'ok', patch: { title: 'Nouveau', content: { class: 'Chart' } } } },
        ],
      }]
      await nextTick()

      expect(wrapper.emitted('visualization-result')!.at(-1)![0]).toMatchObject({ toolCallId: 'c2', kind: 'update' })
    })
  })

  describe('model selector and token usage', () => {
    const TWO_MODELS = [GPT, MISTRAL]
    const pill = (wrapper: ReturnType<typeof mountPanel>) => wrapper.find<HTMLButtonElement>('[data-testid="assistant-model-selector"] button')
    const dialog = (wrapper: ReturnType<typeof mountPanel>) => wrapper.find('[role="dialog"]')
    const usageButton = (wrapper: ReturnType<typeof mountPanel>) => wrapper.find<HTMLButtonElement>('[data-testid="assistant-token-usage"] button')

    async function pick(wrapper: ReturnType<typeof mountPanel>, label: string) {
      await pill(wrapper).trigger('click')
      const option = wrapper.findAll('[role="option"]').find(candidate => candidate.text().includes(label))!
      await option.trigger('click')
    }

    function dialogButton(wrapper: ReturnType<typeof mountPanel>, label: string) {
      return dialog(wrapper).findAll('button').find(button => button.text() === label)!
    }

    it('hides the model selector with fewer than two models', () => {
      modelsState.value.value = []
      expect(mountPanel('resource-1').find('[data-testid="assistant-model-selector"]').exists()).toBe(false)

      modelsState.value.value = [GPT]
      expect(mountPanel('resource-1').find('[data-testid="assistant-model-selector"]').exists()).toBe(false)
    })

    it('shows the default model and sends none until another is picked', async () => {
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')
      expect(pill(wrapper).text()).toContain('GPT-OSS-120B')
      expect(sentModel.get()).toBeNull()

      await pick(wrapper, 'Mistral Medium 3.5')

      expect(pill(wrapper).text()).toContain('Mistral Medium 3.5')
      expect(sentModel.get()).toBe('mistral-medium-3-5')
    })

    it('changes the model of an empty conversation without asking, in a new conversation', async () => {
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')

      await pick(wrapper, 'Mistral Medium 3.5')

      expect(dialog(wrapper).exists()).toBe(false)
      expect(newConversationMock).toHaveBeenCalledOnce()
      expect(sentModel.get()).toBe('mistral-medium-3-5')
    })

    it('does nothing when the current model is picked again', async () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')

      await pick(wrapper, 'GPT-OSS-120B')

      expect(dialog(wrapper).exists()).toBe(false)
      expect(newConversationMock).not.toHaveBeenCalled()
    })

    it('asks in a modal before a model change drops the conversation, then changes it', async () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')

      await pick(wrapper, 'Mistral Medium 3.5')

      expect(dialog(wrapper).text()).toContain('nouvelle conversation')
      expect(newConversationMock).not.toHaveBeenCalled()
      expect(sentModel.get()).toBeNull()

      await dialogButton(wrapper, 'Changer de modèle').trigger('click')

      expect(dialog(wrapper).exists()).toBe(false)
      expect(newConversationMock).toHaveBeenCalledOnce()
      expect(sentModel.get()).toBe('mistral-medium-3-5')
      expect(pill(wrapper).text()).toContain('Mistral Medium 3.5')
    })

    it('keeps the conversation and the model when the change is cancelled', async () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')

      await pick(wrapper, 'Mistral Medium 3.5')
      await dialogButton(wrapper, 'Annuler').trigger('click')

      expect(dialog(wrapper).exists()).toBe(false)
      expect(newConversationMock).not.toHaveBeenCalled()
      expect(sentModel.get()).toBeNull()
      expect(pill(wrapper).text()).toContain('GPT-OSS-120B')
    })

    it('disables the model selector while responding', async () => {
      modelsState.value.value = TWO_MODELS
      chatState.status.value = 'streaming'
      const wrapper = mountPanel('resource-1')

      expect(pill(wrapper).attributes('disabled')).toBeDefined()
      await pill(wrapper).trigger('click')
      expect(wrapper.findAll('[role="option"]')).toHaveLength(0)
    })

    it('shows the token usage only once a question has finished, unavailable when it gave no count', () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      expect(usageButton(mountPanel('resource-1')).exists()).toBe(false)

      chatState.usage.value = 'unavailable'
      expect(usageButton(mountPanel('resource-1')).attributes('aria-label')).toBe('Tokens indisponibles')

      chatState.usage.value = { inputTokens: 1200, outputTokens: 300 }
      expect(usageButton(mountPanel('resource-1')).attributes('aria-label')).toBe(`${(1500).toLocaleString(locale)} tokens utilisés par cette conversation`)
    })

    it('keeps the token usage enabled while responding', () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      chatState.usage.value = 'pending'
      chatState.status.value = 'streaming'

      expect(usageButton(mountPanel('resource-1')).attributes('disabled')).toBeUndefined()
    })

    it('lays out the character counter, then the token usage, then the model', async () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      chatState.usage.value = 'unavailable'
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea').setValue('a'.repeat(3600))

      const footer = wrapper.find('footer').element
      const order = ['[data-testid="assistant-input-counter"]', '[data-testid="assistant-token-usage"]', '[data-testid="assistant-model-selector"]']
        .map(selector => Array.from(footer.querySelectorAll('*')).indexOf(footer.querySelector(selector)!))
      expect(order.every(index => index !== -1)).toBe(true)
      expect(order).toEqual([...order].sort((a, b) => a - b))
    })

    it.each([400, 409])('reloads the models after a %i', async (statusCode) => {
      modelsState.value.value = TWO_MODELS
      mountPanel('resource-1')

      chatState.error.value = Object.assign(new Error('x'), { statusCode })
      await flushPromises()

      expect(reloadModelsMock).toHaveBeenCalledOnce()
    })

    it('goes back to the default model once the chosen one is no longer offered', async () => {
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')
      await pick(wrapper, 'Mistral Medium 3.5')
      reloadModelsMock.mockImplementationOnce(async () => {
        modelsState.value.value = [GPT]
      })

      chatState.error.value = Object.assign(new Error('{"message": "Modèle inconnu."}'), { statusCode: 400 })
      await flushPromises()

      expect(sentModel.get()).toBeNull()
      expect(wrapper.find('[data-testid="assistant-model-selector"]').exists()).toBe(false)
    })

    it('keeps the chosen model after a 400 when udata still offers it', async () => {
      modelsState.value.value = TWO_MODELS
      const wrapper = mountPanel('resource-1')
      await pick(wrapper, 'Mistral Medium 3.5')
      reloadModelsMock.mockResolvedValueOnce(undefined)

      chatState.error.value = Object.assign(new Error('{"message": "Contexte de visualisation invalide."}'), { statusCode: 400 })
      await flushPromises()

      expect(sentModel.get()).toBe('mistral-medium-3-5')
    })

    it('reloads nothing after another error', async () => {
      modelsState.value.value = TWO_MODELS
      mountPanel('resource-1')

      chatState.error.value = Object.assign(new Error('x'), { statusCode: 500 })
      await flushPromises()
      chatState.error.value = new Error('fetch failed')
      await flushPromises()

      expect(reloadModelsMock).not.toHaveBeenCalled()
    })

    // clearError() turns 'error' into 'ready' without a request in between.
    it('leaves the focus on the selector when a model is picked after an error', async () => {
      modelsState.value.value = TWO_MODELS
      chatState.status.value = 'error'
      chatState.error.value = Object.assign(new Error('fetch failed'), {})
      newConversationMock.mockImplementationOnce(() => {
        chatState.error.value = null
        chatState.status.value = 'ready'
      })
      const wrapper = mountPanel('resource-1')
      await flushPromises()

      pill(wrapper).element.focus()
      await pick(wrapper, 'Mistral Medium 3.5')
      await flushPromises()
      await nextTick()

      expect(newConversationMock).toHaveBeenCalledOnce()
      expect(document.activeElement).toBe(pill(wrapper).element)
    })

    // Moving the focus would close the token usage panel the user opened.
    it('leaves the focus on the token usage opened while the answer streams', async () => {
      chatState.messages.value = [assistantTextMessage('Bonjour')]
      chatState.usage.value = { inputTokens: 1, outputTokens: 2 }
      const wrapper = mountPanel('resource-1')
      await wrapper.find('textarea').setValue('Et ensuite ?')
      await wrapper.find('button[aria-label="Envoyer"]').trigger('click')
      chatState.status.value = 'streaming'
      chatState.usage.value = 'pending'
      await nextTick()

      usageButton(wrapper).element.focus()
      chatState.status.value = 'ready'
      await flushPromises()
      await nextTick()

      expect(document.activeElement).toBe(usageButton(wrapper).element)
    })
  })
})

describe('messageUsage', () => {
  it('reads the usage of udata\'s message metadata', () => {
    const usage = { inputTokens: 1, outputTokens: 2 }

    expect(messageUsage({ pydantic_ai: { timestamp: '2026-11-27T09:00:00Z' }, usage })).toEqual(usage)
  })

  it.each([
    ['no metadata', undefined],
    ['metadata without usage', { pydantic_ai: {} }],
    ['a null usage', { usage: null }],
    ['a string count', { usage: { inputTokens: '1', outputTokens: 2 } }],
    ['a negative count', { usage: { inputTokens: -1, outputTokens: 2 } }],
    ['a fractional count', { usage: { inputTokens: 1.5, outputTokens: 2 } }],
    ['a missing count', { usage: { inputTokens: 1 } }],
  ])('is null for %s', (_name, metadata) => {
    expect(messageUsage(metadata)).toBeNull()
  })
})

describe('TokenUsage', () => {
  const mountUsage = (usage: 'pending' | 'unavailable' | { inputTokens: number, outputTokens: number }) => mount(TokenUsage, {
    props: { usage },
  })

  it('details the input, output and total tokens of the conversation', () => {
    const wrapper = mountUsage({ inputTokens: 1200, outputTokens: 300 })

    const text = wrapper.text()
    expect(text).toContain('Tokens utilisés par cette conversation')
    expect(text).toContain('Entrée')
    expect(text).toContain((1200).toLocaleString(locale))
    expect(text).toContain('Réponse')
    expect(text).toContain((300).toLocaleString(locale))
    expect(text).toContain('Total')
    expect(text).toContain((1500).toLocaleString(locale))
    expect(wrapper.find('button').attributes('aria-label')).toBe(`${(1500).toLocaleString(locale)} tokens utilisés par cette conversation`)
  })

  it('says the count comes with the end of the answer while one is being written', () => {
    const wrapper = mountUsage('pending')

    expect(wrapper.text()).toBe('Nombre de tokens disponible à la fin de la réponse')
    expect(wrapper.find('button').attributes('aria-label')).toBe('Nombre de tokens disponible à la fin de la réponse')
  })

  it('says when the count is unavailable', () => {
    const wrapper = mountUsage('unavailable')

    expect(wrapper.text()).toBe('Nombre de tokens utilisés indisponible')
    expect(wrapper.find('button').attributes('aria-label')).toBe('Tokens indisponibles')
  })
})

describe('ModelSelector', () => {
  const mounted: Array<ReturnType<typeof mount>> = []
  const mountSelector = (props: { modelValue?: string | null, disabled?: boolean } = {}) => {
    const wrapper = mount(ModelSelector, {
      props: { models: [GPT, MISTRAL], modelValue: GPT.id, disabled: false, ...props },
      attachTo: document.body,
    })
    mounted.push(wrapper)
    return wrapper
  }

  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
  })

  it('shows the active model and lists the others', async () => {
    const wrapper = mountSelector()

    await nextTick()
    const button = wrapper.find('button')
    // The accessible name is the label plus the active model, both read through aria-labelledby.
    const name = button.attributes('aria-labelledby')!.split(' ').map(id => document.getElementById(id)!.textContent!.trim()).join(' ')
    expect(name).toBe('Modèle de l’assistant GPT-OSS-120B')
    await button.trigger('click')

    const options = wrapper.findAll('[role="option"]')
    expect(options).toHaveLength(2)
    expect(options.find(option => option.text().includes('GPT-OSS-120B'))!.attributes('aria-selected')).toBe('true')
    expect(options.find(option => option.text().includes('Mistral Medium 3.5'))!.attributes('aria-selected')).toBe('false')
  })

  it('emits the picked model', async () => {
    const wrapper = mountSelector()

    await wrapper.find('button').trigger('click')
    await wrapper.findAll('[role="option"]').find(option => option.text().includes('Mistral Medium 3.5'))!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['mistral-medium-3-5']])
  })

  it('is disabled while the assistant answers', async () => {
    const wrapper = mountSelector({ disabled: true })

    const button = wrapper.find('button')
    expect(button.attributes('disabled')).toBeDefined()
    await button.trigger('click')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(0)
  })
})
