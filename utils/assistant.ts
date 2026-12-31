import { isRecord, TABULAR_AGGREGATES } from '@datagouv/components-next'
import type { ChartContent, ChartDraft, DataSeries, DataSeriesType, IndicatorContent, IndicatorDraft, VisualizationForApi, YAxis } from '@datagouv/components-next'

/**
 * Auto-scroll guard for the chat panel: happy-dom cannot model scroll
 * geometry, so the predicate is pure and tested on plain numbers.
 */
export function isNearChatBottom(element: { scrollTop: number, clientHeight: number, scrollHeight: number }, threshold = 80): boolean {
  return element.scrollHeight - element.scrollTop - element.clientHeight <= threshold
}

/**
 * What the assistant sees of the current visualization: the fields it can
 * reason about, never ownership, visibility or extras. `exists` tells a saved
 * visualization (or one being edited) from a new one.
 */
export type AssistantVisualization = {
  exists: boolean
  title: string
  description: string
  content:
    | Pick<ChartContent, 'class' | 'x_axis' | 'y_axis'> & { series: Array<Pick<DataSeries, 'type' | 'column_y' | 'aggregate_y' | 'resource_id' | 'filters'>> }
    | IndicatorContent
}

export function toAssistantVisualization(visualization: VisualizationForApi, exists: boolean): AssistantVisualization {
  const { title, description, content } = visualization
  if (content.class === 'Indicator') return { exists, title, description, content }
  const { x_axis, y_axis, series } = content
  return {
    exists,
    title,
    description,
    content: {
      class: 'Chart',
      x_axis,
      y_axis,
      series: series.map(({ type, column_y, aggregate_y, resource_id, filters }) => ({ type, column_y, aggregate_y, resource_id, filters })),
    },
  }
}

/** `patch` of udata's `update_chart` output: only the fields it changes, `type` being that of every series. */
export type ChartChanges = {
  title?: string
  description?: string
  content: { class: 'Chart', type?: DataSeriesType, y_axis?: Partial<YAxis> }
}

/**
 * `visualization` of udata's `create_chart` / `create_indicator` outputs, with
 * the `value` udata read for an indicator (null otherwise), or the `update_chart` changes.
 */
export type VisualizationToolResult
  = | { toolCallId: string, kind: 'create', visualization: ChartDraft | IndicatorDraft, value: number | null }
    | { toolCallId: string, kind: 'update', patch: ChartChanges }

/**
 * Successful visualization results of a conversation, in message order. Only
 * finished tool parts (`output-available`) whose output has `status === 'ok'`
 * and the expected shape are returned; errors, running calls and malformed
 * outputs are skipped.
 */
export function visualizationToolResults(messages: unknown[]): VisualizationToolResult[] {
  return messages.flatMap(message =>
    isRecord(message) && Array.isArray(message.parts) ? message.parts.flatMap(part => visualizationToolResult(part) ?? []) : [],
  )
}

function isOptional(value: unknown, guard: (value: unknown) => boolean): boolean {
  return value === undefined || guard(value)
}

const isString = (value: unknown): value is string => typeof value === 'string'

// Turned into form fields right away: an axis or a series that is not an object would throw there.
function isCreatedContent(content: Record<string, unknown>): boolean {
  if (content.class === 'Chart') {
    return isRecord(content.x_axis) && (content.y_axis === null || isOptional(content.y_axis, isRecord))
      && Array.isArray(content.series) && content.series.every(isRecord)
  }
  if (content.class === 'Indicator') {
    return isString(content.resource_id) && (TABULAR_AGGREGATES as ReadonlyArray<unknown>).includes(content.aggregate)
  }
  return false
}

function isChartChanges(visualization: Record<string, unknown>): visualization is ChartChanges {
  const { title, description, content } = visualization
  return isOptional(title, isString) && isOptional(description, isString)
    && isRecord(content) && content.class === 'Chart'
    && isOptional(content.type, isString) && isOptional(content.y_axis, isRecord)
}

const CREATE_TOOLS = ['tool-create_chart', 'tool-create_indicator']

// An update and a chart both carry the class Chart: the tool tells changes from a whole chart.
export function visualizationToolResult(part: unknown): VisualizationToolResult | null {
  if (!isRecord(part) || part.state !== 'output-available' || !isString(part.toolCallId)) return null
  const output = part.output
  if (!isRecord(output) || output.status !== 'ok') return null

  if (part.type === 'tool-update_chart') {
    return isRecord(output.patch) && isChartChanges(output.patch) ? { toolCallId: part.toolCallId, kind: 'update', patch: output.patch } : null
  }
  if (!CREATE_TOOLS.includes(part.type as string) || !isRecord(output.visualization)) return null
  const { title, description, content } = output.visualization
  if (!isString(title) || !isString(description) || !isRecord(content) || !isCreatedContent(content)) return null
  const value = content.class === 'Indicator' && typeof output.value === 'number' && Number.isFinite(output.value) ? output.value : null
  return { toolCallId: part.toolCallId, kind: 'create', visualization: { title, description, content } as unknown as ChartDraft | IndicatorDraft, value }
}

/** Tokens the conversation consumed, named after the AI SDK's `LanguageModelUsage` as udata sends them. */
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

export function messageCreatedAt(metadata: unknown): string | null {
  return isRecord(metadata) && isString(metadata.createdAt) ? metadata.createdAt : null
}
