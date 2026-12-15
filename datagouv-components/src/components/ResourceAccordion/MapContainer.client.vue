<template>
  <PreviewError
    v-if="hasError"
    :resource="resource"
    error-type="map_load"
  />
  <div
    v-else
    ref="mapRef"
    class="map size-full"
  />
</template>

<script setup lang = "ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import type OlMap from 'ol/Map'
import { toast } from 'vue-sonner'
import PreviewError from './PreviewError.vue'
import type { Resource } from '../../types/resources'
import { useTranslation } from '../../composables/useTranslation'

type WmsCapabilitiesLayer = { Name: string }

type LayerImportInternals = {
  _serviceUrlImportInput: HTMLInputElement
  _formContainer: HTMLFormElement
  _getCapResponseWMSLayers: Array<WmsCapabilitiesLayer> | null
  _addGetCapWMSLayer: (layerInfo: WmsCapabilitiesLayer | undefined) => void
}

const props = defineProps<{ resource: Resource }>()

const { t } = useTranslation()

let map: OlMap | null = null
let unmounted = false
const mapRef = useTemplateRef('mapRef')
const hasError = ref(false)

async function displayMap() {
  // Dynamic imports for client-only libraries
  const [
    { default: View },
    { default: Map },
    { default: ScaleLine },
    { default: TileLayer },
    { default: OSM },
    geopf,
  ] = await Promise.all([
    import('ol/View'),
    import('ol/Map'),
    import('ol/control/ScaleLine'),
    import('ol/layer/Tile'),
    import('ol/source/OSM'),
    import('geopf-extensions-openlayers'),
  ])

  const { CRS, GeoportalAttribution, GeoportalFullScreen, GeoportalZoom, LayerImport, LayerSwitcher, SearchEngine } = geopf

  await import('ol/ol.css')
  await import('@gouvfr/dsfr/dist/dsfr.css')
  await import('@gouvfr/dsfr/dist/utility/icons/icons.css')
  await import('geopf-extensions-openlayers/css/Dsfr.css')

  // The component may have been unmounted while the libraries were loading
  if (unmounted)
    return

  CRS.load()
  map = new Map({
    target: mapRef.value!,
    layers: [
      new TileLayer({
        source: new OSM(),
      }),
    ],
    view: new View({
      center: [288074.8449901076, 6247982.515792289],
      zoom: 8,
      constrainResolution: true,
    }),
  })

  const scaleControl = new ScaleLine({
    units: 'metric',
    bar: false,
  })
  map.addControl(scaleControl)

  const fullscreen = new GeoportalFullScreen({
    position: 'top-right',
  })
  map.addControl(fullscreen)

  // Place and address search, with autocomplete, backed by the IGN geocoding service.
  // In DSFR mode the magnifier button submits the search instead of toggling the bar,
  // so the bar has to stay open.
  const searchEngine = new SearchEngine({
    // @ts-expect-error `position` is handled by the base control but missing from the published types
    position: 'top-left',
    collapsed: false,
  })
  map.addControl(searchEngine)

  const zoom = new GeoportalZoom({
    position: 'bottom-left',
  })
  map.addControl(zoom)

  const layerSwitcher = new LayerSwitcher({
    options: {
      position: 'top-right',
    },
  })
  map.addControl(layerSwitcher)

  const attributions = new GeoportalAttribution({
    position: 'bottom-right',
    collapsed: false,
  })
  map.addControl(attributions)

  const layerImport = new LayerImport({
    // @ts-expect-error `position` is handled by the base control but missing from the published types
    position: 'bottom-left',
    listable: true,
    layerTypes: ['WMS'],
  })
  // LayerImport has no public API to load a service URL: we fill and submit its form,
  // then add the resource's layer once the GetCapabilities response is parsed.
  const layerImportInternals = layerImport as unknown as LayerImportInternals
  layerImportInternals._serviceUrlImportInput.value = props.resource.url
  layerImportInternals._formContainer.dispatchEvent(new CustomEvent('submit', { cancelable: true }))

  map.addControl(layerImport)

  // Wait for GetCapabilities to be called before trying to show layer
  // TODO: use signal handling to know whether GetCapabilities failed or not
  const waitTimeout = 500
  let retry = 20
  function showLayer() {
    if (!layerImportInternals._getCapResponseWMSLayers) {
      retry--
      if (retry > 0)
        setTimeout(showLayer, waitTimeout)
      else
        hasError.value = true
    }
    else {
      const layerInfo = layerImportInternals._getCapResponseWMSLayers.filter(layer => layer.Name == props.resource.title)[0]
      // The service responded but no layer matched automatically: keep the map up
      // (the user can add it via the import control) and signal it.
      if (!layerInfo)
        toast.info(t('La couche n\'a pas pu être détectée automatiquement. Ajoutez-la via l\'outil d\'import de couches depuis la carte'))
      else
        layerImportInternals._addGetCapWMSLayer(layerInfo)
    }
  }
  setTimeout(showLayer, waitTimeout)
}

onMounted(() => {
  displayMap()
})

onUnmounted(() => {
  unmounted = true
  // Detach the controls and the map so nothing keeps them alive: the SearchEngine control
  // registers a `pointerdown` listener on `document` that it never removes.
  map?.getControls().clear()
  map?.setTarget(undefined)
  map = null
})
</script>

<style scoped>
/* lets the search bar width be capped relative to the map (cqw units) */
.map {
  container-type: inline-size;
}

/* The DSFR position containers are as wide as an icon button, which squeezes the search bar:
   let the widget size to its content and give the input a usable width. */
:deep([id^="GPsearchEngine-"]) {
  width: max-content;
}

:deep([id^="GPsearchEngine-"] form[id^="GPsearchInput-"]) {
  /* capped to keep clear of the top-right column (fullscreen, layer switcher) on narrow
     maps; set on `width` because the library's own `max-width` rule is more specific */
  width: min(280px, calc(100cqw - 8rem));
}

/* Reset button: keep room for it in the input, match the input height, drop the
   DSFR secondary border (drawn by the first four mask layers of its ::after, the
   fifth being the icon). */
:deep([id^="GPsearchEngine-"] input[id^="GPsearchInputText-"]) {
  padding-right: 2.5rem;
}

/* stops above the input's 2px bottom border so its hover background doesn't cover it */
:deep([id^="GPsearchEngine-"] button[id^="GPsearchInputReset-"]) {
  top: 0;
  height: calc(100% - 2px);
  box-shadow: none;
}

:deep([id^="GPsearchEngine-"] button[id^="GPsearchInputReset-"]:hover) {
  background-color: var(--background-contrast-grey-hover);
}

:deep([id^="GPsearchEngine-"] button[id^="GPsearchInputReset-"]:active) {
  background-color: var(--background-contrast-grey-active);
}

:deep([id^="GPsearchEngine-"] button[id^="GPsearchInputReset-"]::after) {
  mask-size: 0 0, 0 0, 0 0, 0 0, auto;
}
</style>
