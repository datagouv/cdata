<template>
  <PreviewWrapper
    file-type="PDF"
    :resource="resource"
    :max-size="config.maxPdfPreviewByteSize"
    :load="load"
    :fill="frame.fullscreen"
    @loaded="renderAllPages"
  >
    <!-- While pdfjs downloads/parses the document, show the A4 skeleton instead of a
         bare "loading" line — it matches the reader framing below seamlessly. -->
    <template #loading>
      <PdfSkeleton :fill="frame.fullscreen" />
    </template>

    <!-- Cap the page width (A4 never needs more) and center on a light backdrop so
         it reads like a document reader. The width cap applies in both modes since
         the render width follows the container; `fill` only drives the height
         (fullscreen fills down, inline stays capped). The scroll container is a plain
         block (not a flex) so the trailing `pb` is reliably scrollable — flex + overflow
         drops the end padding of flex items. -->
    <template #default="{ data }">
      <div
        class="overflow-y-auto bg-gray-100"
        :class="frame.fullscreen ? 'min-h-0 flex-1' : 'max-h-[80vh]'"
      >
        <div class="flex justify-center p-4 pb-16">
          <div
            ref="containerRef"
            class="w-[800px] max-w-full space-y-3"
          >
            <canvas
              v-for="page in (data as PDFDocumentProxy).numPages"
              :key="page"
              :ref="(el) => setCanvasRef(el as HTMLCanvasElement, page)"
              class="w-full bg-white shadow-sm"
            />
          </div>
        </div>
      </div>
    </template>

    <template #too-large-action="{ force }">
      <BrandedButton
        color="secondary"
        @click="force"
      >
        {{ t('Forcer la prévisualisation') }}
      </BrandedButton>
    </template>
  </PreviewWrapper>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
// The legacy build polyfills recent APIs (`Map.prototype.getOrInsertComputed`…) that the
// modern one calls directly, which would break the preview on browsers a few versions old.
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import jbig2Wasm from 'pdfjs-dist/wasm/jbig2.wasm?url'
import openjpegWasm from 'pdfjs-dist/wasm/openjpeg.wasm?url'
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import PreviewWrapper from './PreviewWrapper.vue'
import PdfSkeleton from './PdfSkeleton.vue'
import BrandedButton from '../BrandedButton.vue'
import { useComponentsConfig } from '../../config'
import { useResourceViewFrame } from '../../composables/useResourceViewFrame'
import { useTranslation } from '../../composables/useTranslation'
import type { Resource } from '../../types/resources'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

// pdf.js decodes JBIG2 and JPEG 2000 images (most scanned documents) with WebAssembly
// modules it requests by file name under a `wasmUrl` folder. Vite hashes asset names, so
// no such folder exists: the worker asks this page for the files instead.
const wasmFiles: Record<string, string> = {
  'jbig2.wasm': jbig2Wasm,
  'openjpeg.wasm': openjpegWasm,
}

class BinaryDataFactory {
  async fetch({ kind, filename }: { kind: string, filename: string }): Promise<Uint8Array> {
    const url = kind === 'wasmUrl' ? wasmFiles[filename] : undefined
    if (!url) throw new Error(`No ${kind} file bundled for ${filename}`)
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Unable to load ${url}: HTTP ${response.status}`)
    return new Uint8Array(await response.arrayBuffer())
  }
}

const props = defineProps<{
  resource: Resource
}>()

// Fullscreen, the reader fills the available height instead of the default capped one.
const frame = useResourceViewFrame()

const config = useComponentsConfig()

const { t } = useTranslation()

const containerRef = ref<HTMLElement | null>(null)
let loadingTask: PDFDocumentLoadingTask | null = null
let pdfDoc: PDFDocumentProxy | null = null
const canvasRefs = new Map<number, HTMLCanvasElement>()

function setCanvasRef(el: HTMLCanvasElement | null, pageNum: number) {
  if (el) canvasRefs.set(pageNum, el)
}

async function renderPage(pageNum: number) {
  if (!pdfDoc) return

  const canvas = canvasRefs.get(pageNum)
  if (!canvas) return

  const page = await pdfDoc.getPage(pageNum)

  const containerWidth = containerRef.value?.clientWidth ?? 800
  const unscaledViewport = page.getViewport({ scale: 1 })
  const scale = containerWidth / unscaledViewport.width
  const viewport = page.getViewport({ scale })

  const dpr = window.devicePixelRatio || 1
  canvas.width = viewport.width * dpr
  canvas.height = viewport.height * dpr
  canvas.style.width = `${viewport.width}px`
  canvas.style.height = `${viewport.height}px`

  await page.render({
    canvas,
    viewport,
    transform: [dpr, 0, 0, dpr, 0, 0],
  }).promise
}

const load = async () => {
  loadingTask = pdfjsLib.getDocument({ url: props.resource.url, BinaryDataFactory })
  pdfDoc = await loadingTask.promise
  return pdfDoc
}

const renderAllPages = async () => {
  if (!pdfDoc) return
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    await renderPage(i)
  }
}

onBeforeUnmount(() => {
  loadingTask?.destroy()
})
</script>
