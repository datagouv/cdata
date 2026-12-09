import { RiBarChartBoxLine, RiNumbersLine } from '@remixicon/vue'
import type { Component } from 'vue'
import type { TranslationFunction } from '../composables/useTranslation'
import type { Owned, OwnedWithId } from '../types/owned'
import type { Chart, GenericFilter, Indicator, UnitPosition, VisualizationClass } from '../types/visualizations'

type WithContent = { content: { class: string } }

export function isChart<T extends WithContent>(visualization: T): visualization is Extract<T, Pick<Chart, 'content'>> {
  return visualization.content.class === 'Chart'
}

export function isIndicator<T extends WithContent>(visualization: T): visualization is Extract<T, Pick<Indicator, 'content'>> {
  return visualization.content.class === 'Indicator'
}

export type VisualizationTypeOption = {
  class: VisualizationClass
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
    { class: 'Chart', label: t('Graphique'), pluralLabel: t('Graphiques'), icon: TYPE_ICONS.Chart },
    { class: 'Indicator', label: t('Indicateur'), pluralLabel: t('Indicateurs'), icon: TYPE_ICONS.Indicator },
  ]
}

// Names the raw class it does not support, so that an admin can tell which type udata ships.
export function visualizationTypeLabel(visualization: WithContent, t: TranslationFunction): string {
  const visualizationClass = visualization.content.class
  const option = visualizationTypeOptions(t).find(({ class: optionClass }) => optionClass === visualizationClass)
  return option?.label ?? t('Type non pris en charge ({class})', { class: visualizationClass })
}

export function toOwnedForm(owned: Owned): OwnedWithId {
  return owned.organization ? { organization: owned.organization.id, owner: null } : { owner: owned.owner.id, organization: null }
}

// structuredClone throws on the reactive proxies the forms are wrapped in.
export function copyFilter(filter: GenericFilter | null): GenericFilter | null {
  return filter ? JSON.parse(JSON.stringify(filter)) as GenericFilter : null
}

export function normalizeUnit(unit: string | null): string | null {
  return unit?.trim() || null
}

export const UNIT_SEPARATOR = '\u00A0'

export function unitParts(formatted: string, unit: string | null, unitPosition: UnitPosition | null): Array<string> {
  const normalized = normalizeUnit(unit)
  if (!normalized) return [formatted]
  return unitPosition === 'prefix' ? [normalized, formatted] : [formatted, normalized]
}
