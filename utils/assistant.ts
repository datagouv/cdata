import { isRecord } from '@datagouv/components-next'
import type { ChartDraft, ChartForApi, DataSeries, DataSeriesType, IndicatorDraft, XAxis, YAxis } from '@datagouv/components-next'

/**
 * Auto-scroll guard for the chat panel: happy-dom cannot model scroll
 * geometry, so the predicate is pure and tested on plain numbers.
 */
export function isNearChatBottom(element: { scrollTop: number, clientHeight: number, scrollHeight: number }, threshold = 80): boolean {
  return element.scrollHeight - element.scrollTop - element.clientHeight <= threshold
}

/**
 * What the assistant sees of the current chart: the fields it can reason
 * about, never ownership, visibility or extras. `exists` tells a saved chart
 * (or one being edited) from a new one.
 */
export type AssistantVisualization = {
  exists: boolean
  title: string
  description: string
  x_axis: XAxis
  y_axis?: YAxis | null
  series: Array<Pick<DataSeries, 'type' | 'column_y' | 'aggregate_y' | 'resource_id' | 'filters'>>
}

export function toAssistantVisualization(chart: ChartForApi, exists: boolean): AssistantVisualization {
  const { x_axis, y_axis, series } = chart.content
  return {
    exists,
    title: chart.title,
    description: chart.description,
    x_axis,
    y_axis,
    series: series.map(({ type, column_y, aggregate_y, resource_id, filters }) => ({ type, column_y, aggregate_y, resource_id, filters })),
  }
}

/**
 * Partial chart change produced by udata's `update_chart` tool (`output.patch`).
 */
export type ChartUpdatePatch = {
  title?: string
  description?: string
  type?: DataSeriesType
  y_axis?: Partial<YAxis>
}

/** `chart` is the output of udata's `create_chart` tool, `patch` that of `update_chart`. */
export type ChartToolResult
  = | { toolCallId: string, kind: 'create', chart: ChartDraft }
    | { toolCallId: string, kind: 'update', patch: ChartUpdatePatch }

/**
 * Successful `create_chart` / `update_chart` results of a conversation, in
 * message order. Only finished tool parts (`output-available`) whose output
 * has `status === 'ok'` and the minimal expected shape are returned; errors,
 * running calls and malformed outputs are skipped.
 */
export function chartToolResults(messages: unknown[]): ChartToolResult[] {
  return messages.flatMap(message =>
    isRecord(message) && Array.isArray(message.parts) ? message.parts.flatMap(part => chartToolResult(part) ?? []) : [],
  )
}

export function chartToolResult(part: unknown): ChartToolResult | null {
  if (!isRecord(part) || part.state !== 'output-available' || typeof part.toolCallId !== 'string') return null
  const output = part.output
  if (!isRecord(output) || output.status !== 'ok') return null

  if (part.type === 'tool-create_chart') {
    const chart = output.chart
    // Turned into form fields right away: an axis or a series that is not an object would throw there.
    if (!isRecord(chart) || !isRecord(chart.x_axis) || !isRecord(chart.y_axis)
      || !Array.isArray(chart.series) || !chart.series.every(isRecord)) return null
    const { title, description, x_axis, y_axis, series } = chart
    return { toolCallId: part.toolCallId, kind: 'create', chart: { title, description, content: { class: 'Chart', x_axis, y_axis, series } } as unknown as ChartDraft }
  }
  if (part.type === 'tool-update_chart' && isRecord(output.patch)) {
    return { toolCallId: part.toolCallId, kind: 'update', patch: output.patch as ChartUpdatePatch }
  }
  return null
}

/** `visualization` of udata's `update_chart` output: only the fields it changes, `type` being that of every series. */
export type ChartChanges = {
  title?: string
  description?: string
  content?: { class: 'Chart', type?: DataSeriesType, y_axis?: Partial<YAxis> }
}

/** `visualization` of udata's `create_chart` / `create_indicator` outputs, or the `update_chart` changes. */
export type VisualizationToolResult
  = | { toolCallId: string, kind: 'create', visualization: ChartDraft | IndicatorDraft }
    | { toolCallId: string, kind: 'update', patch: ChartChanges }

/** Tokens a turn consumed, named after the AI SDK's `LanguageModelUsage` as udata sends them. */
export type AssistantTokenUsage = { inputTokens: number, outputTokens: number }

/** 'pending' only exists after a finished turn: before it the counter is 'hidden'. */
export type AssistantUsageState = 'hidden' | 'pending' | 'unavailable' | AssistantTokenUsage

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

/** The `usage` of a message's metadata, null unless it holds both counts: the counter then says "unavailable". */
export function messageUsage(metadata: unknown): AssistantTokenUsage | null {
  if (!isRecord(metadata) || !isRecord(metadata.usage)) return null
  const { inputTokens, outputTokens } = metadata.usage
  if (!isCount(inputTokens) || !isCount(outputTokens)) return null
  return { inputTokens, outputTokens }
}
