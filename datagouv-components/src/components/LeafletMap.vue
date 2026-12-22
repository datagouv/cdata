<template>
  <div
    ref="containerRef"
    class="h-[400px] w-[400px] fr-raw-link"
  />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import type { GeoJsonObject } from 'geojson'
import type * as Leaflet from 'leaflet'

const props = defineProps<{
  geojson: GeoJsonObject
}>()

const containerRef = ref<HTMLElement | null>(null)
let map: Leaflet.Map | null = null
let resizeObserver: ResizeObserver | null = null

onMounted(async () => {
  await import('leaflet/dist/leaflet.css')
  const L = await import('leaflet')

  if (!containerRef.value) return
  const container = containerRef.value
  map = L.map(container)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map)
  const bounds = L.geoJSON(props.geojson).addTo(map).getBounds()

  // A map mounted while hidden (e.g. in a tab panel not shown yet) has a zero-width
  // container: Leaflet would compute the view for a 0px map and keep it once shown.
  // The geometry is therefore framed the first time the container has a width, and
  // a container hidden again is ignored rather than resized to 0px and back.
  let fitted = false
  const fitOrResize = () => {
    if (!map || !container.offsetWidth) return
    if (fitted) {
      map.invalidateSize()
    }
    else if (bounds.isValid()) {
      map.fitBounds(bounds)
      fitted = true
    }
  }
  fitOrResize()

  resizeObserver = new ResizeObserver(fitOrResize)
  resizeObserver.observe(container)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  map?.remove()
})
</script>
