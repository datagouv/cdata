// PROTOTYPE pages-playlists : store simulé, aucune écriture sur l’API réelle.
// Initialisé par les fixtures, les modifications de démo sont gardées dans le localStorage.
import availabilityFixture from './fixtures/availability.json'
import playlistsFixture from './fixtures/playlists.json'
import { v4 as uuidv4 } from 'uuid'
import type { ForcedAvailability, Playlist, PlaylistContent, PlaylistElementClass, ProtoOrganizationRef } from './types'
import { slugify } from '~/utils/headings'

const STORAGE_KEY = 'proto-pages-playlists-v2'

// Organisations du scénario, proposées dans « Je suis membre de… »
export const PROTO_ORGANIZATIONS: Array<ProtoOrganizationRef> = [
  { id: '534fff91a3a7292c64a77f53', slug: 'ministere-de-linterieur', name: 'Ministère de l’Intérieur' },
  { id: '54da1f52c751df59f7467389', slug: 'grand-poitiers-open-data', name: 'Grand Poitiers Open Data' },
  { id: '534fff81a3a7292c64a77e5c', slug: 'institut-national-de-la-statistique-et-des-etudes-economiques-insee', name: 'Insee' },
]

export function findProtoOrganization(org: string) {
  return PROTO_ORGANIZATIONS.find(o => o.id === org || o.slug === org) ?? null
}

type ProtoState = {
  playlists: Array<Playlist>
  availability: Record<string, ForcedAvailability>
  // « Je suis membre de… » : identifiant de l’organisation simulée, ou null (visiteur)
  memberOf: string | null
}

function initialState(): ProtoState {
  return structuredClone({
    playlists: playlistsFixture as Array<Playlist>,
    availability: availabilityFixture as Record<string, ForcedAvailability>,
    memberOf: PROTO_ORGANIZATIONS[0]!.id,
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

  function getPlaylistById(id: string) {
    return state.value.playlists.find(p => p.id === id) ?? null
  }

  // RG-13 / CL-7 : l’URL d’une playlist est unique dans l’organisation ; refus explicite en cas de doublon.
  function isSlugTaken(orgId: string, slug: string, exceptId?: string) {
    return state.value.playlists.some(p => p.organization.id === orgId && p.slug === slug && p.id !== exceptId)
  }

  // P1.5-6 : création en brouillon (RG-3), ou directement publiée
  function createPlaylist(organization: ProtoOrganizationRef, content: PlaylistContent, { publish = false } = {}): Playlist {
    const now = new Date().toISOString()
    const playlist: Playlist = {
      id: `proto-playlist-${uuidv4()}`,
      slug: slugify(content.name),
      name: content.name,
      description: content.description,
      tags: [],
      extras: {},
      created_at: now,
      last_modified: now,
      published: publish ? now : null,
      draft: null,
      organization,
      elements: content.elements,
    }
    state.value.playlists = [...state.value.playlists, playlist]
    return playlist
  }

  // RG-2 : seuls les membres de l’organisation gèrent ses playlists
  function isMemberOf(org: string) {
    const current = state.value.memberOf
    return current !== null && findProtoOrganization(org)?.id === current
  }

  function setMemberOf(orgId: string | null) {
    state.value.memberOf = orgId
  }

  function reset() {
    state.value = initialState()
  }

  return { state, isMemberOf, setMemberOf, listPlaylists, getPlaylist, getPlaylistById, isSlugTaken, createPlaylist, playlistsContaining, forcedAvailability, setForcedAvailability, reset }
}
