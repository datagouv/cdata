import { computed, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'
import { useComponentsConfig } from '../config'
import { useDebouncedRef } from './useDebouncedRef'
import { useRouteQuerySegment } from './useRouteQuerySegment'
import { useFetch } from '../functions/api'
import { RESOURCE_EXPLORER_PAGE_SIZE, RESOURCE_TYPE } from '../functions/resources'
import type { PaginatedArray } from '../types/api'
import type { DatasetV2 } from '../types/datasets'
import type { Resource, ResourceGroup, ResourceType } from '../types/resources'

// Fetches a dataset's resources grouped by type (paginated per type, searchable)
// and derives the currently selected resource from the `resource_id` query param.
// Shared by the dataset page and the explore page so the left navigation behaves
// identically in both.
export async function useDatasetResources(datasetGetter: MaybeRefOrGetter<DatasetV2>) {
  const config = useComponentsConfig()

  const search = ref('')
  const { debounced: searchDebounced, flush } = useDebouncedRef(search, config.searchDebounce ?? 300)

  const datasetId = computed(() => toValue(datasetGetter).id)
  const url = computed(() => `/api/2/datasets/${datasetId.value}/resources/`)

  const makeParams = (type: ResourceType) => computed(() => ({
    type,
    page_size: RESOURCE_EXPLORER_PAGE_SIZE,
    q: searchDebounced.value || undefined,
  }))

  // Evaluated once at setup (before any search) — never changes afterwards
  const hasAnyResources = computed(() => toValue(datasetGetter).resources.total > 0)

  const extraResourcesByType: Ref<Resource[]>[] = RESOURCE_TYPE.map(() => ref<Resource[]>([]))
  const lastPageByType = RESOURCE_TYPE.map(() => ref<PaginatedArray<Resource> | null>(null))

  watch(searchDebounced, () => {
    for (let i = 0; i < RESOURCE_TYPE.length; i++) {
      extraResourcesByType[i]!.value = []
      lastPageByType[i]!.value = null
    }
  })

  // Separate useFetch for loadMore, initialized with immediate: false so it doesn't
  // fetch until execute() is called from the event handler.
  const loadMoreType = ref<ResourceType>('main')
  const loadMorePage = ref(1)
  const loadMoreParams = computed(() => ({
    type: loadMoreType.value,
    page_size: RESOURCE_EXPLORER_PAGE_SIZE,
    page: loadMorePage.value,
    q: searchDebounced.value || undefined,
  }))

  const resourceIdQuery = useRouteQuerySegment('resource_id')
  const initialResourceId = resourceIdQuery.value

  // Vue rule: composables must be called synchronously, before any `await` — `inject()`
  // needs the active component instance, which a plain .ts composable loses after its
  // first await (documented in useTabularProfile.ts). The package's `useFetch` calls
  // `useComponentsConfig()` (an inject) on every call, so we kick off every request
  // up-front, then await them together. This is also the idiomatic Nuxt parallel-fetch.
  const typeFetches = RESOURCE_TYPE.map(type =>
    useFetch<PaginatedArray<Resource>>(url, {
      params: makeParams(type),
      // Only main is server-rendered; the rest hydrate client-side to keep SSR light.
      server: type === 'main',
    }),
  )
  const loadMoreFetch = useFetch<PaginatedArray<Resource>>(url, { params: loadMoreParams, immediate: false, watch: false })
  // The resource pointed at by `resource_id` (SSR / deep link) may live beyond the first
  // page of its type group, so it wouldn't be in flatResources — fetch it directly.
  const fetchedResourceFetch = initialResourceId
    ? useFetch<Resource>(`/api/1/datasets/${datasetId.value}/resources/${initialResourceId}/`)
    : null

  const typeResults = await Promise.all(typeFetches)
  const { data: loadMoreData, status: loadMoreStatus, execute: executeLoadMore } = await loadMoreFetch
  const fetchedResource = fetchedResourceFetch ? (await fetchedResourceFetch).data : ref<Resource | null>(null)

  const rawDataByType = typeResults.map(result => result.data)

  // Which type group is currently loading its next page. A single loadMoreFetch is
  // shared across types, so we track the type here to show the spinner on the right
  // group's "Charger plus…" button.
  const loadingType = ref<ResourceType | null>(null)

  const loadMore = async (type: ResourceType) => {
    const index = RESOURCE_TYPE.indexOf(type)
    if (index === -1) return
    const lastPage = lastPageByType[index]!
    const extraRef = extraResourcesByType[index]!
    const previousItems = extraRef.value

    loadMoreType.value = type
    loadMorePage.value = (lastPage.value?.page ?? 1) + 1
    loadingType.value = type
    try {
      await executeLoadMore()

      // Changing the search replaces the list, even if the user then clears it.
      if (extraRef.value !== previousItems) return
      const page = loadMoreData.value
      if (loadMoreStatus.value !== 'success' || !Array.isArray(page?.data)) return
      extraRef.value = [...previousItems, ...page.data]
      lastPage.value = page
    }
    finally {
      loadingType.value = null
    }
  }

  const groups = computed<ResourceGroup[]>(() => {
    return RESOURCE_TYPE
      .map((type, index) => {
        const rawData = rawDataByType[index]!
        const extraData = extraResourcesByType[index]!
        return {
          type: type as ResourceType,
          total: lastPageByType[index]!.value?.total ?? rawData.value?.total ?? 0,
          items: [...(rawData.value?.data ?? []), ...extraData.value],
        }
      })
      .filter(group => group.items.length > 0)
  })

  const flatResources = computed(() => groups.value.flatMap(g => g.items))

  // The URL is the single source of truth for the selection: no ref to keep in
  // sync, navigation is done with plain links that change `resource_id`.
  let lastShown: Resource | null = null
  const remember = (resource: Resource | null) => {
    if (resource) lastShown = resource
    return resource
  }

  const selectedResource = computed<Resource | null>(() => {
    const wantedId = resourceIdQuery.value
    const fromList = flatResources.value.find(r => r.id === wantedId)
    if (fromList) return remember(fromList)
    // Clearing the sidebar search can move the selected file past the first page.
    if (lastShown && lastShown.id === wantedId) return lastShown
    // `fetchedResource` answers for `initialResourceId` only: it holds that one
    // resource, so using it for any other id would show something the URL doesn't
    // point at.
    if (wantedId && wantedId === initialResourceId) return remember(fetchedResource.value)
    // A search that matches nothing narrows the navigation, it doesn't unload the
    // viewer — keep showing what we had, which is the dataset's first resource when
    // nothing has been clicked yet.
    return remember(flatResources.value[0] ?? null) ?? lastShown
  })

  function updateSearch(newSearch: string) {
    search.value = newSearch
    // Only a reset skips the debounce: typing must stay debounced, since each
    // change fires one request per resource type.
    if (!newSearch) flush()
  }

  return {
    groups,
    hasAnyResources,
    selectedResource,
    loadMore,
    loadingType,
    search,
    updateSearch,
  }
}
