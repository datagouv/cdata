<template>
  <PreviewError
    v-if="errorType"
    :resource
    :error-type="errorType"
    :title="t('API indisponible.')"
    hide-cta
  />
  <div v-else>
    <div class="fr-mb-4w">
      <TranslationT
        tag="p"
        keypath="L'{link} de {platform} permet d'interroger ce fichier sans le télécharger. L'API de ce fichier est générée automatiquement :"
      >
        <template #link>
          <AppLink
            :to="TABULAR_API_DOC_URL"
            class="link"
          >
            {{ t("API tabulaire") }}
          </AppLink>
        </template>
        <template #platform>
          {{ config.name }}
        </template>
      </TranslationT>
      <p>{{ t("- Si le fichier est modifié, l'API sera mise à jour et sa structure pourra changer.") }}</p>
      <p>{{ t("- Si le fichier est supprimé, l'API sera également supprimée.") }}</p>
      <p>{{ t("Pour des usages pérennes, prévoyez que cette API dépend directement du fichier source.") }}</p>
      <p v-if="config.tabularApiUrl">
        {{ t("L'URL de base de l'API tabulaire est {url}.", { url: config.tabularApiUrl }) }}
      </p>
    </div>
    <OpenApiViewer :url="`${config.tabularApiUrl}/api/resources/${resource.id}/swagger/`" />
  </div>
</template>

<script setup lang="ts">
import AppLink from '../AppLink.vue'
import OpenApiViewer from '../OpenApiViewer/OpenApiViewer.vue'
import TranslationT from '../TranslationT.vue'
import PreviewError from './PreviewError.vue'
import { useComponentsConfig } from '../../config'
import { useTranslation } from '../../composables/useTranslation'
import { TABULAR_API_DOC_URL } from '../../functions/tabularApi'
import type { PreviewErrorType } from '../../functions/previewErrors'
import type { Resource } from '../../types/resources'

defineProps<{
  resource: Resource
  // Why the file has no API. Without it, the API is there and the tab documents it.
  errorType?: PreviewErrorType
}>()

const { t } = useTranslation()
const config = useComponentsConfig()
</script>
