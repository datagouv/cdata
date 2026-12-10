<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/">
        {{ $t('Accueil') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ $t('Visualisations') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ $t('Formulaire de publication') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <VisualizationEditor
      v-model="drafts"
      @created="showEditUrl"
    />
  </div>
</template>

<script setup lang="ts">
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import VisualizationEditor from '~/components/Visualizations/VisualizationEditor.vue'
import { newDrafts } from '~/utils/visualizationDrafts'

const me = useMe()
const { t } = useTranslation()

const drafts = ref(newDrafts({ organization: null, owner: me.value.id }, t))

// Not the router, which would remount the editor and lose the conversation; `current` keeps its next push from writing the creation URL back.
function showEditUrl(id: string) {
  const path = `/admin/beta/visualizations/${id}`
  window.history.replaceState({ ...window.history.state, current: path }, '', path)
}
</script>
