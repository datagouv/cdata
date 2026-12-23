import { isIndicator, isRecord, useTranslation } from '@datagouv/components-next'
import type { ChartDraft, IndicatorDraft } from '@datagouv/components-next'
import { queryRowCount, toolCalls } from './toolCalls'
import type { ToolCall } from './toolCalls'
import { visualizationToolResult } from '~/utils/assistant'

// A blank or non-string value is no intent: the sentence is left out rather than guessed.
function cleanIntent(value: unknown): string | null {
  if (typeof value !== 'string') return null
  // The second trim drops the space French puts before « ? » and « ! ».
  const intent = value.trim().replace(/[.!?…]+$/, '').trim()
  return intent === '' ? null : intent
}

export function useTurnReasoning() {
  const { t, locale } = useTranslation()

  function rowsSentence(call: ToolCall): string {
    const output = call.part.output
    if (!isRecord(output) || output.status !== 'ok') return ''
    if (output.more_groups === true) return t('Le résultat retenu compte plus de 50 valeurs ; seules les 50 premières ont été lues.')
    const count = queryRowCount(output)
    if (count === null) return ''
    return t('Le résultat retenu ne contient aucune ligne. | Le résultat retenu contient 1 ligne. | Le résultat retenu contient {rows} lignes.', { n: count, rows: count.toLocaleString(locale) })
  }

  function visualizationSentence(visualization: ChartDraft | IndicatorDraft): string {
    if (isIndicator(visualization)) return t('J’ai choisi un indicateur : la réponse tient en une seule valeur.')
    const type = visualization.content.series[0]?.type
    if (type === 'line') return t('J’ai choisi un graphique en courbes pour rendre ces résultats plus faciles à comparer.')
    if (type === 'histogram') return t('J’ai choisi un histogramme pour rendre ces résultats plus faciles à comparer.')
    if (type === 'area') return t('J’ai choisi un graphique en aires pour rendre ces résultats plus faciles à comparer.')
    if (type === 'pie') return t('J’ai choisi un camembert pour montrer la part de chaque valeur dans le total.')
    if (type === 'donut') return t('J’ai choisi un donut pour montrer la part de chaque valeur dans le total.')
    return t('J’ai choisi un graphique pour rendre ces résultats plus faciles à comparer.')
  }

  function queryIntent(call: ToolCall | undefined): string | null {
    return call && isRecord(call.part.input) ? cleanIntent(call.part.input.purpose) : null
  }

  return function buildReasoning(parts: unknown[]): string[] {
    const queries = toolCalls(parts).filter(call => call.status === 'succeeded' && call.type === 'tool-query_data')
    const results = parts.flatMap(part => visualizationToolResult(part) ?? [])
    const created = results.flatMap(result => result.kind === 'create' ? [result.visualization] : [])
    const lastCreated = created.at(-1)
    const intent = queryIntent(queries.at(-1)) ?? (lastCreated ? cleanIntent(lastCreated.description) : null)

    const sentences: string[] = []
    if (intent) sentences.push(t('J’ai compris votre demande ainsi : {intent}.', { intent }))
    if (queries.length) {
      const opening = queries.length === 1
        ? t('J’ai interrogé les données nécessaires à la réponse.')
        : t('J’ai effectué {count} calculs pour vérifier ou corriger le résultat.', { count: queries.length })
      sentences.push([opening, rowsSentence(queries.at(-1)!)].filter(Boolean).join(' '))
    }
    if (lastCreated) sentences.push(visualizationSentence(lastCreated))
    if (results.some(result => result.kind === 'update')) {
      sentences.push(t('J’ai appliqué les modifications demandées au graphique existant sans recalculer ses données.'))
    }
    return sentences
  }
}
