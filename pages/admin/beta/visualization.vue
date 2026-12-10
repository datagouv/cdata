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

// Not the router: the edit page would remount the editor, losing the assistant conversation. A reload then edits the saved visualization.
function showEditUrl(id: string) {
  window.history.replaceState(window.history.state, '', `/admin/beta/visualizations/${id}`)
}
</script>
