import type { TranslationFunction } from '../composables/useTranslation'
import type { Chart } from '../types/visualizations'

export function isChart<T extends { class: string }>(visualization: T): visualization is Extract<T, Pick<Chart, 'class'>> {
  return visualization.class === 'Chart'
}

// Names the raw class it does not support, so that an admin can tell which type udata ships.
export function visualizationTypeLabel(visualization: { class: string }, t: TranslationFunction): string {
  if (isChart(visualization)) return t('Graphique')
  return t('Type non pris en charge ({class})', { class: visualization.class })
}
