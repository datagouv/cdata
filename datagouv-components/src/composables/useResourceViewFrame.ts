import { computed, inject, provide, ref, toValue, type InjectionKey, type MaybeRefOrGetter, type Ref } from 'vue'

/**
 * Where a resource is shown, as opposed to what is shown: the views of its tabs adapt
 * their size, margins and buttons to it.
 */
export type ResourceViewFrame = {
  // The accordion of the dataset page, or the explorer (inline or fullscreen).
  layout: 'accordion' | 'explorer'
  // The explorer owns the whole page: the views grow down to the bottom.
  fullscreen: boolean
  // The user may edit the resource: the error messages offer the producer's actions.
  canEdit: boolean
}

const resourceViewFrameKey: InjectionKey<Ref<ResourceViewFrame>> = Symbol('resourceViewFrame')

// Provided by `ResourceAccordion` and `ResourceExplorerViewer`.
export function provideResourceViewFrame(frame: MaybeRefOrGetter<ResourceViewFrame>) {
  provide(resourceViewFrameKey, computed(() => toValue(frame)))
}

// Outside of them (e.g. a tabular explorer on its own), a plain visitor's accordion.
export function useResourceViewFrame(): Ref<ResourceViewFrame> {
  return inject(resourceViewFrameKey, ref({ layout: 'accordion', fullscreen: false, canEdit: false }))
}

// For a view drawn edge to edge (the map, the PDF, the table): cancels the padding the
// tab puts around its content.
export function edgeToEdgeClass(frame: ResourceViewFrame): string {
  return frame.layout === 'explorer' ? '-m-4' : '-mx-4'
}

// The box of a map: edge to edge, a fixed height inline, the remaining height fullscreen.
export function mapBoxClass(frame: ResourceViewFrame): string[] {
  return [edgeToEdgeClass(frame), frame.fullscreen ? 'flex min-h-0 flex-1 flex-col' : 'h-[600px]']
}
