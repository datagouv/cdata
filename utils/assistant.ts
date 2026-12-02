import { isRecord } from '@datagouv/components-next'
import type { ChartDraft, ChartForApi, DataSeries, DataSeriesType, XAxis, YAxis } from '@datagouv/components-next'

/**
 * Auto-scroll guard for the chat panel: happy-dom cannot model scroll
 * geometry, so the predicate is pure and tested on plain numbers.
 */
export function isNearChatBottom(element: { scrollTop: number, clientHeight: number, scrollHeight: number }, threshold = 80): boolean {
  return element.scrollHeight - element.scrollTop - element.clientHeight <= threshold
}

/**
 * What the assistant sees of the current chart, in the shape of the visualizations
 * API: the fields it can reason about, never ownership, visibility or extras.
 * `exists` tells a saved chart (or one being edited) from a new one.
 */
export type AssistantVisualization = {
  exists: boolean
  title: string
  description: string
  content: {
    class: 'Chart'
    x_axis: XAxis
    y_axis: YAxis
    series: Array<Pick<DataSeries, 'type' | 'column_y' | 'aggregate_y' | 'resource_id' | 'filters'>>
  }
}

export function toAssistantVisualization(chart: ChartForApi, exists: boolean): AssistantVisualization {
  const { x_axis, y_axis, series } = chart.content
  return {
    exists,
    title: chart.title,
    description: chart.description,
    content: {
      class: 'Chart',
      x_axis,
      y_axis,
      series: series.map(({ type, column_y, aggregate_y, resource_id, filters }) => ({ type, column_y, aggregate_y, resource_id, filters })),
    },
  }
}

/**
 * Partial chart change produced by udata's `update_chart` tool (`output.patch`), in
 * the shape of the visualization: the i-th item of `content.series` changes the
 * i-th series, `{}` leaves it as it is.
 */
export type ChartUpdatePatch = {
  title?: string
  description?: string
  content?: {
    y_axis?: Partial<YAxis>
    series?: Array<{ type?: DataSeriesType }>
  }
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
    const content = isRecord(chart) ? chart.content : null
    // Turned into form fields right away: an axis or a series that is not an object would throw there.
    if (!isRecord(content) || content.class !== 'Chart' || !isRecord(content.x_axis) || !isRecord(content.y_axis)
      || !Array.isArray(content.series) || !content.series.every(isRecord)) return null
    return { toolCallId: part.toolCallId, kind: 'create', chart: chart as unknown as ChartDraft }
  }
  if (part.type === 'tool-update_chart' && isRecord(output.patch)) {
    return { toolCallId: part.toolCallId, kind: 'update', patch: output.patch as ChartUpdatePatch }
  }
  return null
}

/** Tokens a turn consumed, named after the AI SDK's `LanguageModelUsage` as udata sends them. */
export type AssistantTokenUsage = { inputTokens: number, outputTokens: number }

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
