<template>
  <!-- The chart box is self-contained: title, description, chart and source travel together,
       on the public page, a dataset page, an editorial page or an embed. -->
  <Teleport
    to="body"
    :disabled="!isFullscreen"
  >
    <figure
      ref="frameRef"
      class="m-0 flex min-w-0 flex-col bg-white"
      :class="isFullscreen ? 'fixed inset-0 z-[1001]' : 'border border-gray-default rounded-xs'"
    >
      <div class="flex items-start justify-between gap-4 border-b border-gray-default px-5 py-4">
        <div class="min-w-0 flex-1">
          <component
            :is="titleTag"
            class="m-0 text-xl/7 font-bold text-gray-title"
          >
            {{ chart.title }}
          </component>
          <div
            v-if="chart.description"
            class="mt-1"
          >
            <p
              :id="descriptionId"
              ref="descriptionRef"
              class="m-0 whitespace-pre-line text-sm/6 text-gray-plain"
              :class="{ 'line-clamp-2': !descriptionExpanded }"
            >
              {{ chart.description }}
            </p>
            <button
              v-if="descriptionOverflows || descriptionExpanded"
              type="button"
              class="mt-0.5 text-sm/6 text-new-primary underline underline-offset-3 decoration-1 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus"
              :aria-expanded="descriptionExpanded"
              :aria-controls="descriptionId"
              @click="descriptionExpanded = !descriptionExpanded"
            >
              {{ descriptionExpanded ? $t('Voir moins') : $t('Voir plus') }}
            </button>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <details
            ref="copyMenuRef"
            class="relative"
          >
            <summary
              class="flex size-8 cursor-pointer list-none items-center justify-center rounded-xs border border-gray-default bg-white text-gray-plain hover:bg-gray-some focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus [&::-webkit-details-marker]:hidden"
              :aria-label="$t('Copier le graphique')"
              :title="$t('Copier le graphique')"
            >
              <RiFileCopyLine
                class="size-4"
                aria-hidden="true"
              />
            </summary>
            <div class="absolute right-0 top-[calc(100%+4px)] z-10 w-52 rounded-xs border border-gray-default bg-white p-1 shadow-lg">
              <button
                type="button"
                class="flex h-8 w-full items-center rounded-xs px-2.5 text-left text-sm text-gray-plain hover:bg-gray-some"
                @click="copyImage"
              >
                {{ $t('Copier comme image') }}
              </button>
              <button
                type="button"
                class="flex h-8 w-full items-center rounded-xs px-2.5 text-left text-sm text-gray-plain hover:bg-gray-some"
                @click="downloadImage"
              >
                {{ $t('Télécharger l’image (PNG)') }}
              </button>
              <p
                v-if="copyStatus"
                class="m-0 mt-1 border-t border-gray-default px-2.5 py-1.5 text-xs text-gray-medium"
                role="status"
              >
                {{ copyStatus }}
              </p>
            </div>
          </details>
          <button
            type="button"
            class="flex h-8 shrink-0 items-center justify-center gap-2 rounded-xs border border-gray-default bg-white text-sm text-gray-plain hover:bg-gray-some focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus"
            :class="isFullscreen ? 'px-3' : 'w-8'"
            :aria-label="isFullscreen ? $t('Quitter le plein écran') : $t('Afficher le graphique en plein écran')"
            :title="isFullscreen ? $t('Quitter le plein écran') : $t('Afficher en plein écran')"
            @click="isFullscreen = !isFullscreen"
          >
            <component
              :is="isFullscreen ? RiFullscreenExitLine : RiFullscreenLine"
              class="size-4"
              aria-hidden="true"
            />
            <span v-if="isFullscreen">{{ $t('Réduire') }}</span>
          </button>
        </div>
      </div>

      <div
        ref="chartRef"
        class="min-w-0 p-5"
        :class="isFullscreen ? 'min-h-0 flex-1 [&_[role=img]]:h-[calc(100dvh-14rem)]' : ''"
      >
        <ClientOnly>
          <ChartViewerWrapper :chart />
          <template #fallback>
            <div class="h-96" />
          </template>
        </ClientOnly>
      </div>

      <figcaption class="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-gray-default px-5 py-2 text-xs/5 text-gray-medium">
        <template v-if="producer">
          <span>{{ $t('Graphique : {producer}', { producer }) }}</span>
          <span aria-hidden="true">·</span>
        </template>
        <span>{{ $t('Source :') }}</span>
        <template
          v-for="(source, index) in sources"
          :key="source.resource.id"
        >
          <span
            v-if="index > 0"
            aria-hidden="true"
          >·</span>
          <CdataLink
            v-if="source.dataset"
            :to="source.dataset.page"
            class="link text-xs/5"
          >
            {{ source.dataset.title }}
          </CdataLink>
          <span v-else>{{ source.resource.title }}</span>
        </template>
        <span v-if="!sources.length">{{ $t('data.gouv.fr') }}</span>
        <template v-if="dataUpdatedAt">
          <span aria-hidden="true">·</span>
          <TranslationT keypath="Données du {date}">
            <template #date>
              <FormattedDate
                :date="dataUpdatedAt"
                :options="{ dateStyle: 'medium' }"
              />
            </template>
          </TranslationT>
        </template>
      </figcaption>
    </figure>
  </Teleport>
</template>

<script setup lang="ts">
import { FormattedDate, TranslationT, useTranslation, type Chart } from '@datagouv/components-next'
import { RiFileCopyLine, RiFullscreenExitLine, RiFullscreenLine } from '@remixicon/vue'
import { onKeyStroke, useElementSize } from '@vueuse/core'
import { oldestUpdate, type ChartSource } from '~/composables/useChartSources'

const props = withDefaults(defineProps<{
  chart: Chart
  sources: Array<ChartSource>
  // h1 on the chart page, h2 or h3 where the chart sits inside another page.
  titleTag?: 'h1' | 'h2' | 'h3'
}>(), {
  titleTag: 'h2',
})

const { t } = useTranslation()

const ChartViewerWrapper = defineAsyncComponent(() => import('@datagouv/components-next/chart').then(m => m.ChartViewerWrapper))

const producer = computed(() => {
  if (props.chart.organization) return props.chart.organization.name
  if (props.chart.owner) return `${props.chart.owner.first_name} ${props.chart.owner.last_name}`
  return null
})
const dataUpdatedAt = computed(() => oldestUpdate(props.sources))

// Description: two lines, then "Voir plus" when it is longer.
const descriptionId = useId()
const descriptionRef = useTemplateRef('descriptionRef')
const descriptionExpanded = ref(false)
const descriptionOverflows = ref(false)
const { width: descriptionWidth } = useElementSize(descriptionRef)
watch([descriptionWidth, () => props.chart.description], async () => {
  await nextTick()
  const el = descriptionRef.value
  if (el && !descriptionExpanded.value) descriptionOverflows.value = el.scrollHeight > el.clientHeight + 1
}, { immediate: true })

// Fullscreen: the frame leaves the page and covers the window, site header included
// (z-[1000]); Escape brings it back.
const isFullscreen = ref(false)
onKeyStroke('Escape', () => {
  isFullscreen.value = false
})
// ECharts listens to the window size only.
watch(isFullscreen, async () => {
  await nextTick()
  window.dispatchEvent(new Event('resize'))
})

// Copy: the image carries the title, the description and the source, so it can be
// pasted anywhere without losing its context.
const copyMenuRef = useTemplateRef('copyMenuRef')
const chartRef = useTemplateRef('chartRef')
const copyStatus = ref('')

function wrap(context: CanvasRenderingContext2D, text: string, width: number): Array<string> {
  const lines: Array<string> = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(' ')) {
      const candidate = line ? `${line} ${word}` : word
      if (context.measureText(candidate).width > width && line) {
        lines.push(line)
        line = word
      }
      else {
        line = candidate
      }
    }
    lines.push(line)
  }
  return lines
}

function composeImage(): Promise<Blob | null> {
  const source = chartRef.value?.querySelector('canvas')
  if (!source) return Promise.resolve(null)
  const scale = 2
  const padding = 32
  const chartWidth = source.clientWidth
  const chartHeight = source.clientHeight
  const width = chartWidth + padding * 2
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  context.font = '14px Marianne, Arial, sans-serif'
  const descriptionLines = props.chart.description ? wrap(context, props.chart.description, chartWidth).slice(0, 4) : []
  const headerHeight = 40 + descriptionLines.length * 20 + 16
  const footerHeight = 40
  canvas.width = width * scale
  canvas.height = (headerHeight + chartHeight + footerHeight) * scale
  context.scale(scale, scale)
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, headerHeight + chartHeight + footerHeight)
  context.fillStyle = '#161616'
  context.font = 'bold 20px Marianne, Arial, sans-serif'
  context.fillText(props.chart.title, padding, 36)
  context.fillStyle = '#3a3a3a'
  context.font = '14px Marianne, Arial, sans-serif'
  descriptionLines.forEach((line, index) => context.fillText(line, padding, 60 + index * 20))
  context.drawImage(source, padding, headerHeight, chartWidth, chartHeight)
  context.fillStyle = '#666'
  context.font = '11px Marianne, Arial, sans-serif'
  const caption = [
    producer.value ? t('Graphique : {producer}', { producer: producer.value }) : null,
    t('Source : {source}', { source: props.sources.map(s => s.dataset?.title ?? s.resource.title).join(', ') || 'data.gouv.fr' }),
  ].filter(Boolean).join(' · ')
  context.fillText(caption, padding, headerHeight + chartHeight + 24)
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
}

async function copyImage() {
  const blob = await composeImage()
  try {
    if (!blob) throw new Error('no image')
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    copyStatus.value = t('Image copiée')
  }
  catch {
    copyStatus.value = t('La copie a échoué : téléchargez l’image.')
  }
}

async function downloadImage() {
  const blob = await composeImage()
  if (!blob) return
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${props.chart.slug || 'graphique'}.png`
  link.click()
  URL.revokeObjectURL(link.href)
  copyMenuRef.value?.removeAttribute('open')
}
</script>
