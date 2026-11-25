// PROTOTYPE pages-playlists : résolution des éléments d’une playlist vers les vrais objets de l’API (lecture seule).
// RG-16 : un objet introuvable (supprimé) ou privé est indisponible ; un objet archivé reste affiché avec son badge.
import type { MaybeRefOrGetter } from 'vue'
import { usePrototypeStore } from './store'
import type { PlaylistElement, PlaylistElementClass, ResolvedElement, ResolvedObject } from './types'

const ENDPOINTS: Record<PlaylistElementClass, (id: string) => string> = {
  Dataset: id => `/api/2/datasets/${id}/`,
  Dataservice: id => `/api/1/dataservices/${id}/`,
  Reuse: id => `/api/1/reuses/${id}/`,
}

// Cache partagé : un objet n’est demandé qu’une fois par session.
const cache = new Map<string, Promise<ResolvedObject | null>>()

function fetchObject(apiBase: string, cls: PlaylistElementClass, id: string): Promise<ResolvedObject | null> {
  const key = `${cls}:${id}`
  if (!cache.has(key)) {
    // $fetch nu plutôt que $api : un 404 ne doit pas afficher la page d’erreur.
    cache.set(key, $fetch(ENDPOINTS[cls](id), { baseURL: apiBase })
      .then(object => ({ class: cls, object }) as ResolvedObject)
      .catch(() => null))
  }
  return cache.get(key)!
}

function isPrivate(resolved: ResolvedObject) {
  return Boolean(resolved.object.private)
}

export function useResolvedElements(elements: MaybeRefOrGetter<Array<PlaylistElement>>) {
  const config = useRuntimeConfig()
  const store = usePrototypeStore()
  const fetched = ref(new Map<string, ResolvedObject | null>())

  watch(() => toValue(elements).map(e => e.element), async (refs) => {
    if (import.meta.server) return
    await Promise.all(refs.map(async (rel) => {
      if (!rel) return
      const key = `${rel.class}:${rel.id}`
      if (fetched.value.has(key)) return
      const resolved = await fetchObject(config.public.apiBase, rel.class, rel.id)
      fetched.value.set(key, resolved)
    }))
  }, { immediate: true, deep: true })

  return computed<Array<ResolvedElement>>(() => toValue(elements).map((element) => {
    if (!element.element) return { element, state: 'unavailable', resolved: null }
    const { class: cls, id } = element.element
    const key = `${cls}:${id}`
    if (!fetched.value.has(key)) return { element, state: 'loading', resolved: null }
    const resolved = fetched.value.get(key) ?? null
    const forced = store.forcedAvailability(cls, id)
    if (!resolved || isPrivate(resolved) || forced === 'deleted' || forced === 'private') {
      return { element, state: 'unavailable', resolved }
    }
    if (forced === 'archived') {
      // Démonstration CL-3 : on marque l’objet réel comme archivé pour afficher le badge existant.
      const archivedAt = new Date().toISOString()
      const object = resolved.class === 'Dataservice'
        ? { ...resolved.object, archived_at: archivedAt }
        : { ...resolved.object, archived: archivedAt }
      return { element, state: 'available', resolved: { ...resolved, object } as ResolvedObject }
    }
    return { element, state: 'available', resolved }
  }))
}
