import { RiBarChartBoxLine, RiNumbersLine } from '@remixicon/vue'
import type { Component } from 'vue'
import type { TranslationFunction } from '../composables/useTranslation'
import type { Chart, Indicator, VisualizationClass } from '../types/visualizations'

/** The class of a visualization; udata before visualizations only served charts, without `class`. */
export function visualizationClass(visualization: { class?: string }): string {
  return visualization.class ?? 'Chart'
}

export function isChart<T extends { class?: string }>(visualization: T): visualization is Extract<T, Pick<Chart, 'class'>> {
  return visualizationClass(visualization) === 'Chart'
}

export function isIndicator<T extends { class?: string }>(visualization: T): visualization is Extract<T, Pick<Indicator, 'class'>> {
  return visualizationClass(visualization) === 'Indicator'
}

export type VisualizationTypeOption = {
  class: VisualizationClass
  /** The `type` query parameter of the udata API */
  filter: 'chart' | 'indicator'
  label: string
  pluralLabel: string
  icon: Component
}

const TYPE_ICONS: Record<VisualizationClass, Component> = {
  Chart: RiBarChartBoxLine,
  Indicator: RiNumbersLine,
}

export function visualizationTypeIcon(visualizationType: VisualizationClass): Component {
  return TYPE_ICONS[visualizationType]
}

export function visualizationTypeOptions(t: TranslationFunction): Array<VisualizationTypeOption> {
  return [
    { class: 'Chart', filter: 'chart', label: t('Graphique'), pluralLabel: t('Graphiques'), icon: TYPE_ICONS.Chart },
    { class: 'Indicator', filter: 'indicator', label: t('Chiffre clé'), pluralLabel: t('Chiffres clés'), icon: TYPE_ICONS.Indicator },
  ]
}

// Names the raw class it does not support, so that an admin can tell which type udata ships.
export function visualizationTypeLabel(visualization: { class?: string }, t: TranslationFunction): string {
  const option = visualizationTypeOptions(t).find(({ class: optionClass }) => optionClass === visualizationClass(visualization))
  return option?.label ?? t('Type non pris en charge ({class})', { class: visualizationClass(visualization) })
}
