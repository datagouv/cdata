// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import L from 'leaflet'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LeafletMap from '~/datagouv-components/src/components/LeafletMap.vue'

vi.mock('leaflet/dist/leaflet.css', () => ({}))

const geojson = {
  type: 'Polygon',
  coordinates: [[[2.2, 48.8], [2.4, 48.8], [2.4, 48.9], [2.2, 48.9], [2.2, 48.8]]],
} as const

// happy-dom does no layout: the container width and the resize notifications are driven by hand.
let containerWidth = 0
let notifyResize: () => void = () => {}
const disconnect = vi.fn()

beforeEach(() => {
  containerWidth = 0
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => containerWidth)
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) {
      notifyResize = callback
    }

    observe() {}
    disconnect = disconnect
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  disconnect.mockClear()
})

async function render() {
  const wrapper = mount(LeafletMap, { props: { geojson }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

describe('a LeafletMap', () => {
  it('frames the geometry at mount when it is visible', async () => {
    containerWidth = 400
    const fitBounds = vi.spyOn(L.Map.prototype, 'fitBounds')
    await render()
    expect(fitBounds).toHaveBeenCalledOnce()
    expect(fitBounds.mock.calls[0]![0]).toEqual(L.geoJSON(geojson).getBounds())
  })

  it('mounted hidden, frames the geometry once, when it becomes visible', async () => {
    const fitBounds = vi.spyOn(L.Map.prototype, 'fitBounds')
    await render()
    notifyResize()
    expect(fitBounds).not.toHaveBeenCalled()

    containerWidth = 400
    notifyResize()
    expect(fitBounds).toHaveBeenCalledOnce()

    containerWidth = 600
    notifyResize()
    expect(fitBounds).toHaveBeenCalledOnce()
  })

  it('removes the map and stops observing on unmount', async () => {
    const remove = vi.spyOn(L.Map.prototype, 'remove')
    const wrapper = await render()
    wrapper.unmount()
    expect(disconnect).toHaveBeenCalledOnce()
    expect(remove).toHaveBeenCalledOnce()
  })
})
