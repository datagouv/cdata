// PROTOTYPE pages-playlists : store simulé, aucune écriture sur l’API réelle.
// Initialisé par les fixtures, les modifications de démo sont gardées dans le localStorage.
import availabilityFixture from './fixtures/availability.json'
import playlistsFixture from './fixtures/playlists.json'
import type { ForcedAvailability, Playlist, PlaylistElementClass } from './types'

const STORAGE_KEY = 'proto-pages-playlists-v1'

type ProtoState = {
  playlists: Array<Playlist>
  availability: Record<string, ForcedAvailability>
}

function initialState(): ProtoState {
  return structuredClone({
    playlists: playlistsFixture as Array<Playlist>,
    availability: availabilityFixture as Record<string, ForcedAvailability>,
  })
}

function matchesOrganization(playlist: Playlist, org: string) {
  return playlist.organization.id === org || playlist.organization.slug === org
}

export function usePrototypeStore() {
  const state = useState<ProtoState>('proto-pages-playlists', initialState)
  const restored = useState('proto-pages-playlists-restored', () => false)

  // Côté client seulement, après l’hydratation (le rendu serveur part des fixtures) :
  // relire les modifications de démo, puis les enregistrer à chaque changement.
  if (import.meta.client && !restored.value) {
    restored.value = true
    onNuxtReady(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved) state.value = JSON.parse(saved)
      }
      catch {
        // stockage indisponible : on garde les fixtures
      }
      // Portée détachée : la sauvegarde survit au démontage du composant qui a ouvert le store.
      effectScope(true).run(() => watch(state, (value) => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
        }
        catch {
          // stockage indisponible : les modifications restent en mémoire
        }
      }, { deep: true }))
    })
  }

  // Vue visiteur : publiées seulement (RG-3, RG-5)
  function listPlaylists(org: string, { includeDrafts = false } = {}) {
    return state.value.playlists
      .filter(p => matchesOrganization(p, org) && (includeDrafts || p.published))
      .sort((a, b) => (b.published ?? b.last_modified).localeCompare(a.published ?? a.last_modified))
  }

  function getPlaylist(org: string, slug: string, { includeDrafts = false } = {}) {
    return state.value.playlists.find(p => matchesOrganization(p, org) && p.slug === slug && (includeDrafts || p.published)) ?? null
  }

  // Lien inverse « Présent dans… » : playlists publiées, toutes organisations (RG-14, RG-5, RG-17)
  function playlistsContaining(cls: PlaylistElementClass, id: string) {
    return state.value.playlists
      .filter(p => p.published && p.elements.some(e => e.element?.class === cls && e.element.id === id))
      .sort((a, b) => b.published!.localeCompare(a.published!))
  }

  function forcedAvailability(cls: PlaylistElementClass, id: string): ForcedAvailability | null {
    return state.value.availability[`${cls}:${id}`] ?? null
  }

  function setForcedAvailability(cls: PlaylistElementClass, id: string, value: ForcedAvailability | null) {
    const key = `${cls}:${id}`
    const { [key]: _previous, ...others } = state.value.availability
    state.value.availability = value ? { ...others, [key]: value } : others
  }

  function reset() {
    state.value = initialState()
  }

  return { state, listPlaylists, getPlaylist, playlistsContaining, forcedAvailability, setForcedAvailability, reset }
}
