<template>
  <div>
    <!-- Desktop: bounded to the window like the prototype, each panel scrolls inside.
    Mobile keeps the natural page flow. -->
    <div class="rounded-md border border-new-gray-light bg-white lg:flex lg:h-[calc(100dvh-3rem)] lg:min-h-[640px] lg:max-h-[860px] lg:flex-col lg:overflow-hidden">
      <VisualizationSourceBand
        v-model:producer="producer"
        v-model:dataset="dataset"
        v-model:resource="resource"
        :resource-id="drafts.resourceId"
        :column-count="columnCount(selectedProfile)"
        :status-id="sourceStatusId"
        :locked="saving"
        @update:resource-id="(id: string) => chooseResource(drafts, id)"
        @retry="load([drafts.resourceId])"
      />

      <!-- Each column carries its own header: on mobile the columns stack, and
        a header must stay above its own panel. -->
      <div class="grid lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]">
        <section
          class="min-w-0 lg:col-span-7 lg:flex lg:min-h-0 lg:flex-col"
          :aria-labelledby="previewHeadingId"
        >
          <div class="flex shrink-0 items-center gap-3 bg-gray-some py-2 px-6 shadow-[inset_0_-1px_0_var(--color-gray-default)]">
            <div class="min-w-0 flex-1">
              <h2
                :id="previewHeadingId"
                class="mb-0 text-xs font-bold"
              >
                {{ $t('Visualisation') }}
              </h2>
              <p class="mb-0 mt-0.5 text-[11px] leading-4 text-new-gray-medium">
                {{ $t('Prévisualisation et données source') }}
              </p>
            </div>
            <BrandedButton
              v-if="showPublish"
              size="xs"
              class="shrink-0"
              :icon="RiSendPlaneLine"
              :loading="saving"
              :disabled="!canPublish"
              :aria-describedby="publishBlockedBy"
              @click="save"
            >
              {{ assistantBusy ? $t('L’assistant répond…') : published ? $t('Publier les modifications') : $t('Publier la visualisation') }}
            </BrandedButton>
          </div>
          <div
            v-if="showPublish && (mixedSeries || missingFieldsWarning)"
            class="shrink-0 space-y-3 border-b border-gray-default py-3 px-6"
            data-testid="chart-publish-warnings"
          >
            <SimpleBanner
              v-if="mixedSeries"
              :id="mixedSeriesId"
              type="danger"
              data-testid="chart-mixed-series"
            >
              <p>
                {{ $t('Les séries n\'ont pas toutes le même type ou le même filtre : ce formulaire ne peut pas les publier sans leur donner à toutes le même.') }}
              </p>
              <p class="mb-0 mt-1 text-xs">
                {{ $t('L’aperçu montre la visualisation enregistrée : vos modifications n’y apparaissent pas.') }}
              </p>
            </SimpleBanner>
            <BannerAction
              v-if="missingFieldsWarning"
              type="danger"
              role="alert"
              :title="missingFields.some(field => field.key === 'title' || field.key === 'description') ? $t('Titre et description obligatoires pour publier') : undefined"
            >
              {{ $t('À compléter : {fields}.', { fields: humanJoin(missingFields.map(field => field.label)) }) }}
              <template #button>
                <BrandedButton @click="focusFirstMissingField">
                  {{ $t('Compléter') }}
                </BrandedButton>
              </template>
            </BannerAction>
          </div>
          <div class="space-y-4 py-4 px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div
              v-if="drafts.resourceId"
              class="overflow-hidden rounded-md border border-gray-default divide-y divide-gray-default"
              :data-testid="drafts.class === 'Chart' ? 'chart-preview-block' : 'indicator-preview-block'"
            >
              <template v-if="drafts.class === 'Chart'">
                <div class="p-4">
                  <h3 class="font-medium text-lg text-new-gray-dark mb-0">
                    {{ drafts.chart.title || $t('Sans titre') }}
                  </h3>
                  <p
                    v-if="drafts.chart.description"
                    class="text-new-gray-medium mt-4 mb-0"
                  >
                    {{ drafts.chart.description }}
                  </p>
                </div>
                <BlankState
                  v-if="!hasChart"
                  :id="emptyStateId"
                  :icon="RiBarChartBoxLine"
                  :title="$t('Aucun graphique créé')"
                  :description="assistantEnabled ? $t('Utilisez l’assistant ou l’édition manuelle pour créer votre première visualisation.') : $t('Configurez votre première visualisation dans l’édition manuelle.')"
                />
                <p
                  v-else-if="chartLacksColumnY"
                  class="m-0 px-4 py-8 text-center text-gray-medium"
                >
                  {{ $t('Choisissez une colonne Y pour afficher le graphique.') }}
                </p>
              </template>
              <div v-if="drafts.class === 'Indicator' || (hasChart && !chartLacksColumnY)">
                <ClientOnly>
                  <VisualizationViewer
                    ref="viewer"
                    :visualization="viewerVisualization"
                  />
                </ClientOnly>
              </div>
              <p
                v-if="drafts.class === 'Indicator' && drafts.indicator.description"
                class="mb-0 p-4 text-new-gray-medium"
              >
                {{ drafts.indicator.description }}
              </p>
              <div
                v-if="sourceText"
                class="px-4 py-2 text-sm text-new-gray-medium"
              >
                {{ $t('Source') }}: {{ sourceText }}
              </div>
            </div>
            <BlankState
              v-else
              :icon="classIcon"
              :title="$t('Aucune source sélectionnée')"
              :description="$t('Choisissez un jeu de données et une ressource dans le bandeau source pour commencer.')"
            />
          </div>
        </section>

        <section
          class="min-w-0 border-t border-new-gray-medium-clic lg:col-span-5 lg:flex lg:min-h-0 lg:flex-col lg:border-l lg:border-t-0"
          :aria-labelledby="editorHeadingId"
        >
          <div class="shrink-0 bg-gray-some py-2 px-6 shadow-[inset_0_-1px_0_var(--color-gray-default)]">
            <h2
              :id="editorHeadingId"
              class="mb-0 text-xs font-bold"
            >
              {{ published ? $t('Modifier la visualisation') : $t('Créer une visualisation') }}
            </h2>
            <p
              v-if="assistantEnabled"
              class="mb-0 mt-0.5 text-[11px] leading-4 text-new-gray-medium"
            >
              {{ published ? $t('Assistant de modification de visualisation') : $t('Assistant de création de visualisation') }}
            </p>
          </div>
          <TabGroup
            underline
            class="flex flex-col lg:min-h-0 lg:flex-1"
            :selected-index="tabs.findIndex(tab => tab.key === selectedTab)"
            @change="selectedTab = tabs[$event]!.key"
          >
            <TabList
              class="shrink-0 px-6"
              :aria-label="$t('Mode de création')"
            >
              <Tab
                v-for="tab in tabs"
                :key="tab.key"
              >
                <component
                  :is="tab.icon"
                  class="size-4"
                  aria-hidden="true"
                />
                {{ tab.label }}
              </Tab>
            </TabList>

            <TabPanels class="flex flex-col lg:min-h-0 lg:flex-1">
              <TabPanel
                v-if="assistantEnabled"
                :unmount="false"
                class="flex flex-col py-4 px-6 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-new-primary lg:min-h-0 lg:flex-1"
                data-testid="assistant-panel"
              >
                <ClientOnly>
                  <ChatPanel
                    ref="chatPanel"
                    :resource-id="drafts.resourceId || null"
                    :visualization="assistantContext"
                    :columns="columns"
                    :resource="chatResource"
                    :locked="saving"
                    @visualization-result="applyResult"
                  />
                </ClientOnly>
              </TabPanel>

              <TabPanel
                :unmount="false"
                class="flex flex-col focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-new-primary lg:min-h-0 lg:flex-1"
                data-testid="form-panel"
              >
                <!-- Publishing belongs to the header button: Enter in a field submits nothing. -->
                <form
                  class="py-6 px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
                  novalidate
                  @submit.prevent
                >
                  <!-- Locked while publishing: the request sent and the image captured after it must show the same visualization. -->
                  <fieldset
                    v-if="drafts.resourceId"
                    class="m-0 min-w-0 space-y-6"
                    :disabled="saving"
                    data-testid="manual-form-fields"
                  >
                    <RequiredExplanation />
                    <!-- Locked like the chart types: removing the series that differ would replace the filter edited meanwhile. -->
                    <VisualizationFilters
                      v-if="drafts.class === 'Chart'"
                      v-model="drafts.chart.filter"
                      :columns="columns"
                      :disabled="mixedSeries"
                      :aria-describedby="showPublish && mixedSeries ? mixedSeriesId : undefined"
                    />
                    <VisualizationFilters
                      v-else
                      v-model="drafts.indicator.filters"
                      :columns="columns"
                    />

                    <div class="min-w-0 border-t border-new-gray-light py-4">
                      <fieldset class="m-0 min-w-0 space-y-4">
                        <legend class="mb-2 text-xs font-bold">
                          {{ $t('Contenu') }}
                        </legend>
                        <div
                          class="fr-input-group"
                          :class="{ 'fr-input-group--error': getFirstError('title') }"
                        >
                          <label
                            :for="titleId"
                            class="font-bold fr-label"
                          >{{ $t('Titre') }} <Required :required="true" /></label>
                          <!-- aria-required, not required: the native bubble would replace the inline errors and the publish warning of useForm. -->
                          <input
                            :id="titleId"
                            ref="titleInput"
                            v-model="form.title"
                            type="text"
                            class="w-full fr-input"
                            :class="{ 'fr-input--error': getFirstError('title') }"
                            aria-required="true"
                            :aria-invalid="getFirstError('title') ? 'true' : undefined"
                            :aria-describedby="getFirstError('title') ? titleErrorId : undefined"
                            @blur="touch('title')"
                          >
                          <p
                            v-if="getFirstError('title')"
                            :id="titleErrorId"
                            class="fr-error-text"
                          >
                            {{ getFirstError('title') }}
                          </p>
                        </div>

                        <div
                          class="fr-input-group"
                          :class="{ 'fr-input-group--error': getFirstError('description') }"
                        >
                          <label
                            :for="descriptionId"
                            class="font-bold fr-label"
                          >{{ $t('Description') }} <Required :required="true" /></label>
                          <textarea
                            :id="descriptionId"
                            ref="descriptionInput"
                            v-model="form.description"
                            class="w-full fr-input"
                            :class="{ 'fr-input--error': getFirstError('description') }"
                            rows="2"
                            aria-required="true"
                            :aria-invalid="getFirstError('description') ? 'true' : undefined"
                            :aria-describedby="getFirstError('description') ? descriptionErrorId : undefined"
                            @blur="touch('description')"
                          />
                          <p
                            v-if="getFirstError('description')"
                            :id="descriptionErrorId"
                            class="fr-error-text"
                          >
                            {{ getFirstError('description') }}
                          </p>
                        </div>
                      </fieldset>
                    </div>

                    <div class="min-w-0 border-t border-new-gray-light py-4">
                      <VisualizationTypeChooser
                        v-model="visualizationClass"
                        v-model:chart-type="chartType"
                        :series="drafts.chart.series"
                        :chart-type-locked="mixedSeries"
                        :chart-type-described-by="showPublish && mixedSeries ? mixedSeriesId : undefined"
                      />
                    </div>

                    <ChartFields
                      v-if="drafts.class === 'Chart'"
                      ref="chartFields"
                      v-model="drafts.chart"
                      :columns-of="columnsOf"
                      :show-column-y-errors="!!getFirstError('series')"
                      :resource-id="drafts.resourceId"
                    />
                    <IndicatorFields
                      v-else
                      ref="indicatorFields"
                      v-model="drafts.indicator"
                      :columns="columnsOf(drafts.resourceId)"
                      :column-error="getFirstError('column') ?? undefined"
                    />
                  </fieldset>
                  <BlankState
                    v-else
                    :icon="RiSettings3Line"
                    :title="$t('Aucune visualisation à configurer')"
                    :description="$t('Sélectionnez d’abord un jeu de données et une ressource.')"
                    data-testid="form-panel-empty"
                  />
                </form>
              </TabPanel>
            </TabPanels>
          </TabGroup>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Chart, ChartDraftForm, Indicator, IndicatorDraftForm, Owned, Resource, VisualizationClass } from '@datagouv/components-next'
import { BannerAction, BlankState, BrandedButton, SimpleBanner, Tab, TabGroup, TabList, TabPanel, TabPanels, aggregateNeedsColumn, hasMixedSeries, humanJoin, isChart, toast, useTranslation, visualizationTypeOptions } from '@datagouv/components-next'
import { RiBarChartBoxLine, RiSendPlaneLine, RiSettings3Line, RiSparklingLine } from '@remixicon/vue'
import type { Component } from 'vue'
import { computed, defineAsyncComponent, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import ChartFields from './ChartFields.vue'
import IndicatorFields from './IndicatorFields.vue'
import { columnCount, useResourceProfiles } from './useResourceProfiles'
import VisualizationFilters from './VisualizationFilters.vue'
import VisualizationSourceBand from './VisualizationSourceBand.vue'
import VisualizationTypeChooser from './VisualizationTypeChooser.vue'
import { required, ruleIf, useForm } from '~/composables/useForm'
import { columnYMessage, serieRequiresColumnY } from '~/utils/charts'
import type { DatasetSuggest } from '~/types/types'
import { isMeAdmin } from '~/utils/auth'
import { activeForm, applyAssistantResult, assistantVisualization, awaitsNewResourceColumns, chooseResource, draftForApi, fitDraftToColumns, isChartShowable, setChartType, setProducer, switchClass } from '~/utils/visualizationDrafts'
import type { AssistantResultOutcome, VisualizationDrafts } from '~/utils/visualizationDrafts'
import type { VisualizationToolResult } from '~/utils/assistant'

const drafts = defineModel<VisualizationDrafts>({ required: true })

const props = defineProps<{
  initialVisualization?: Chart | Indicator
}>()

const emit = defineEmits<{ created: [id: string] }>()

// Loaded on demand: it brings the AI SDK and zod, whose eval probe a strict CSP reports.
const ChatPanel = defineAsyncComponent(() => import('~/components/Assistant/ChatPanel.vue'))
const VisualizationViewer = defineAsyncComponent(() => import('@datagouv/components-next/chart').then(m => m.VisualizationViewer))

const { $api, $fileApi } = useNuxtApp()
const runtimeConfig = useRuntimeConfig()
const { t } = useTranslation()
const isAdmin = isMeAdmin()
const assistantEnabled = Boolean(runtimeConfig.public.assistantEnabled)

const previewHeadingId = useId()
const editorHeadingId = useId()
const titleId = useId()
const titleErrorId = useId()
const descriptionId = useId()
const descriptionErrorId = useId()
const sourceStatusId = useId()
const mixedSeriesId = useId()
const emptyStateId = useId()

const { profiles, load, columnsOf } = useResourceProfiles()
const producer = ref<Owned | null>(null)
const dataset = ref<DatasetSuggest | null>(null)
const resource = ref<Resource | null>(null)
const savedVisualization = ref<Chart | Indicator | null>(props.initialVisualization ?? null)
// Not savedVisualization: it is set by the creation, before the image upload ends the first publication.
const published = ref(!!props.initialVisualization)
const viewer = ref<InstanceType<typeof VisualizationViewer> | null>(null)
const chatPanel = ref<InstanceType<typeof ChatPanel> | null>(null)
const assistantBusy = computed(() => chatPanel.value?.busy ?? false)

const selectedProfile = computed(() => drafts.value.resourceId ? profiles.value[drafts.value.resourceId] : undefined)
const columns = computed(() => columnsOf(drafts.value.resourceId) ?? [])
const form = computed(() => activeForm(drafts.value))

const typeOptions = visualizationTypeOptions(t)
const classIcon = computed(() => typeOptions.find(option => option.class === drafts.value.class)!.icon)

const visualizationClass = computed<VisualizationClass>({
  get: () => drafts.value.class,
  set: (to) => {
    forgetPublishAttempt()
    switchClass(drafts.value, to, columnsOf(drafts.value.resourceId), t)
  },
})

type EditorTab = 'assistant' | 'manual'
const tabs = computed(() => [
  ...(assistantEnabled ? [{ key: 'assistant' as const, label: t('Assistant'), icon: RiSparklingLine }] : []),
  { key: 'manual' as const, label: t('Édition manuelle'), icon: RiSettings3Line },
] satisfies Array<{ key: EditorTab, label: string, icon: Component }>)
// The assistant opens a new visualization, while an existing one is usually tweaked by hand.
const selectedTab = ref<EditorTab>(props.initialVisualization || !assistantEnabled ? 'manual' : 'assistant')

const hasChart = computed(() => isChartShowable(drafts.value.chart))
const serieRequiringColumnY = computed(() => drafts.value.class === 'Chart' ? drafts.value.chart.series.find(serie => serieRequiresColumnY(serie, columnsOf)) : undefined)
const chartLacksColumnY = computed(() => !!serieRequiringColumnY.value)
// An indicator always previews: its missing column is a field error, named by the publish warning.
const hasVisualization = computed(() => drafts.value.class === 'Indicator' || hasChart.value)
// A chart created through the API may have them; the assistant gives every series one type and one filter.
const mixedSeries = computed(() => drafts.value.class === 'Chart' && hasMixedSeries(drafts.value.chart))
const chartType = computed({
  get: () => drafts.value.chart.chart_type,
  set: type => type && setChartType(drafts.value.chart, type, columnsOf(drafts.value.resourceId)),
})

const isSaved = computed(() => !!savedVisualization.value)
const assistantContext = computed(() => assistantVisualization(drafts.value, isSaved.value, columnsOf))

const chatResource = computed(() => resource.value ? { title: resource.value.title, format: resource.value.format || null } : null)

const sourceText = computed(() => {
  if (!dataset.value) return ''
  const orgName = producer.value?.organization?.name || ''
  return `${dataset.value.title}${orgName ? ` - ${orgName}` : ''} - datagouv.fr`
})

function chartDataFields(chart: ChartDraftForm) {
  return [chart.series, chart.x_axis, chart.y_axis, chart.filter, chart.chart_type]
}

const preview = ref(draftForApi(drafts.value))
// The form gives every series one type and filter: a mixed chart previews as stored.
const viewerVisualization = computed(() => mixedSeries.value && savedVisualization.value ? savedVisualization.value : preview.value)
// A new object reloads the chart, hence not on its title; the indicator viewer shows its title and reloads on its data only.
watch(
  () => drafts.value.class === 'Chart' ? chartDataFields(drafts.value.chart) : drafts.value.indicator,
  () => {
    preview.value = draftForApi(drafts.value)
  },
  { deep: true },
)

const indicatorNeedsColumn = computed(() => drafts.value.class === 'Indicator' && aggregateNeedsColumn(drafts.value.indicator.aggregate))
const { touch, isTouched, getFirstError, validate, removeErrorsAndWarnings } = useForm<ChartDraftForm | IndicatorDraftForm>(form, {
  title: [required()],
  description: [required()],
  column: [ruleIf(indicatorNeedsColumn, required(t('Choisissez une colonne pour ce calcul.')))],
  series: [() => serieRequiringColumnY.value ? columnYMessage(t, serieRequiringColumnY.value) : null],
})
const titleInput = useTemplateRef('titleInput')
const descriptionInput = useTemplateRef('descriptionInput')
const indicatorFields = useTemplateRef('indicatorFields')
const chartFields = useTemplateRef('chartFields')
type RequiredField = { key: 'title' | 'description' | 'column' | 'series', label: string, focus: () => void }
const requiredFields = computed<Array<RequiredField>>(() => [
  { key: 'title', label: t('Titre'), focus: () => titleInput.value?.focus() },
  { key: 'description', label: t('Description'), focus: () => descriptionInput.value?.focus() },
  drafts.value.class === 'Indicator'
    ? { key: 'column' as const, label: t('Colonne'), focus: () => indicatorFields.value?.focusColumn() }
    : { key: 'series' as const, label: t('Colonne Y'), focus: () => chartFields.value?.focusColumnY() },
])
const missingFields = computed(() => requiredFields.value.filter(field => getFirstError(field.key)))
// The publish warning only follows a refused save, not the inline errors of a blurred field.
const saveBlocked = ref(false)
const saving = ref(false)
const showPublish = computed(() => !!drafts.value.resourceId && isAdmin)
// What the assistant may send meanwhile would replace the preview whose image is uploaded.
const canPublish = computed(() => hasVisualization.value && !mixedSeries.value && !assistantBusy.value && !awaitsNewResourceColumns(drafts.value))
const missingFieldsWarning = computed(() => saveBlocked.value && hasVisualization.value && missingFields.value.length > 0)
const publishBlockedBy = computed(() => {
  if (canPublish.value) return undefined
  if (mixedSeries.value) return mixedSeriesId
  // The button's own text gives this reason.
  if (assistantBusy.value) return undefined
  if (!columns.value.length) return sourceStatusId
  return emptyStateId
})
// Cleared on the values, not on the errors: touch() empties a field's errors while it revalidates.
watch(() => [requiredFields.value.map(field => (form.value as Record<string, unknown>)[field.key]), indicatorNeedsColumn.value, chartLacksColumnY.value], async () => {
  if (saveBlocked.value) {
    if (await validate()) saveBlocked.value = false
    return
  }
  for (const { key } of requiredFields.value) {
    if (isTouched(key)) touch(key)
  }
})

// The errors of the type left would otherwise show on the new one before any publish attempt.
function forgetPublishAttempt() {
  removeErrorsAndWarnings()
  saveBlocked.value = false
}

watch(producer, (owned) => {
  // setProducer reads its id: a producer without one must not reach it.
  if (owned?.organization?.id || owned?.owner?.id) setProducer(drafts.value, owned)
})

watch(() => drafts.value.resourceId, (id) => {
  if (id) load([id])
}, { immediate: true })

watch(() => columnsOf(drafts.value.resourceId), (resourceColumns) => {
  fitDraftToColumns(drafts.value, resourceColumns)
})

// The chat already says the tool succeeded: the user must learn the page did not follow.
function applyResult(result: VisualizationToolResult) {
  const reasons: Record<Exclude<AssistantResultOutcome, 'applied'>, string> = {
    'not-a-chart': t('Le résultat de l’assistant n’a pas été appliqué : la visualisation affichée n’est pas un graphique.'),
    'other-class': drafts.value.class === 'Chart'
      ? t('Le résultat de l’assistant n’a pas été appliqué : il propose un indicateur, alors que la visualisation enregistrée est un graphique.')
      : t('Le résultat de l’assistant n’a pas été appliqué : il propose un graphique, alors que la visualisation enregistrée est un indicateur.'),
    'other-resource': t('Le résultat de l’assistant n’a pas été appliqué : la ressource a changé pendant sa réponse.'),
    'type-refused': t('Le type de graphique proposé par l’assistant n’a pas été appliqué : les séries du graphique ne le permettent plus.'),
  }
  const shown = drafts.value.class
  const outcome = applyAssistantResult(drafts.value, result, isSaved.value, columnsOf(drafts.value.resourceId))
  if (outcome !== 'applied') toast.warning(reasons[outcome])
  else if (drafts.value.class !== shown) forgetPublishAttempt()
}

async function focusFirstMissingField() {
  // The fields live in the manual tab: open it first when the assistant is shown.
  if (selectedTab.value !== 'manual') {
    selectedTab.value = 'manual'
    await nextTick()
  }
  missingFields.value[0]?.focus()
}

async function captureImage(): Promise<Blob | null> {
  try {
    const imageUrl = await viewer.value?.capture()
    return imageUrl ? await (await fetch(imageUrl)).blob() : null
  }
  catch (error) {
    console.error('Failed to capture the visualization image:', error)
    return null
  }
}

async function uploadImage(id: string) {
  const image = await captureImage()
  if (!image) {
    toast.warning(t('La visualisation est publiée sans image : son aperçu n’a pas pu être capturé.'))
    return
  }
  const formData = new FormData()
  formData.set('file', image, 'image.png')
  try {
    await $fileApi(`/api/1/visualizations/${id}/image/`, { method: 'POST', body: formData })
  }
  catch {
    // $fileApi already shows the error in a toast; the visualization itself is saved.
  }
}

async function publish() {
  const body = JSON.stringify({ ...draftForApi(drafts.value), private: false })
  const update = savedVisualization.value?.id
  let saved: Chart | Indicator
  try {
    saved = update
      ? await $api<Chart | Indicator>(`/api/1/visualizations/${update}/`, { method: 'PATCH', body })
      : await $api<Chart | Indicator>('/api/1/visualizations/', { method: 'POST', body })
  }
  catch {
    // $api already shows the error in a toast.
    return
  }
  savedVisualization.value = saved

  if (isChart(saved)) await uploadImage(saved.id)
  published.value = true
  toast.success(update ? t('Visualisation mise à jour !') : t('Visualisation publiée !'))
  // Last: the page leaves the editor for the edit page, which would drop the image upload.
  if (!update) emit('created', saved.id)
}

async function save() {
  // Set before the first await: a second click while validating would pass the guard
  // too, and create a second visualization.
  if (saving.value || !canPublish.value) return
  saving.value = true
  let valid = false
  try {
    valid = await validate()
    saveBlocked.value = !valid
    if (valid) await publish()
  }
  finally {
    saving.value = false
  }
  // After the finally: a field disabled by the saving lock cannot take the focus.
  if (!valid) {
    await nextTick()
    await focusFirstMissingField()
  }
}

if (props.initialVisualization) {
  const { organization, owner } = props.initialVisualization
  producer.value = organization ? { organization, owner: null } : { organization: null, owner }
  if (isChart(props.initialVisualization)) {
    load([...new Set(props.initialVisualization.content.series.map(serie => serie.resource_id).filter(Boolean))])
  }
}
</script>
