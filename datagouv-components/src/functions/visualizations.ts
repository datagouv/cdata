import type { TranslationFunction } from '../composables/useTranslation'
import type { Chart } from '../types/visualizations'

/** The class of a visualization; udata before visualizations only served charts, without `class`. */
export function visualizationClass(visualization: { class?: string }): string {
  return visualization.class ?? 'Chart'
}

export function isChart<T extends { class?: string }>(visualization: T): visualization is Extract<T, Pick<Chart, 'class'>> {
  return visualizationClass(visualization) === 'Chart'
}

export function unsupportedVisualizationLabel(t: TranslationFunction): string {
  return t('Type de visualisation non pris en charge')
}

// Names the raw class it does not support, so that an admin can tell which type udata ships.
export function visualizationTypeLabel(visualization: { class?: string }, t: TranslationFunction): string {
  if (isChart(visualization)) return t('Graphique')
  return t('Type non pris en charge ({class})', { class: visualizationClass(visualization) })
}
