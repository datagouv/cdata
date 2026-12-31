import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useComponentsConfig } from '../config'
import { getResourceTabs, type ResourceTabKey, type ResourceTabsContext } from '../functions/resourceTabs'
import type { Dataset, DatasetV2 } from '../types/datasets'
import type { Resource } from '../types/resources'
import { useTranslation } from './useTranslation'

export type ResourceTabsDisplay = Omit<ResourceTabsContext, 'dataset' | 'tabularApiUrl' | 'tabularAllowRemote'>

export function useResourceTabs(
  resource: MaybeRefOrGetter<Resource>,
  dataset: MaybeRefOrGetter<Dataset | DatasetV2>,
  display: MaybeRefOrGetter<ResourceTabsDisplay>,
) {
  const config = useComponentsConfig()
  const { t } = useTranslation()

  const resourceTabs = computed(() => getResourceTabs(toValue(resource), {
    ...toValue(display),
    dataset: toValue(dataset),
    tabularApiUrl: config.tabularApiUrl,
    tabularAllowRemote: config.tabularAllowRemote,
  }))

  const tabs = computed(() => {
    const labels: Record<ResourceTabKey, string> = {
      'map': t('Carte'),
      'preview': t('Aperçu'),
      'data': t('Données'),
      'data-structure': t('Structure des données'),
      'description': t('Description'),
      'metadata': t('Métadonnées'),
      'downloads': t('Téléchargements'),
      'api': t('API'),
    }
    return resourceTabs.value.tabs.map(tab => ({ ...tab, label: labels[tab.key] }))
  })

  const defaultTabKey = computed(() => resourceTabs.value.defaultTab)

  return { tabs, defaultTabKey }
}
