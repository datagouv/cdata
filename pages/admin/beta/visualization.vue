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
      @created="openEditPage"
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

function openEditPage(id: string) {
  return navigateTo(`/admin/beta/visualizations/${id}`, { replace: true })
}
</script>
