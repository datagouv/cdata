// PROTOTYPE pages-playlists : store simulé, aucune écriture sur l’API réelle.
// Initialisé par les fixtures, les modifications de démo sont gardées dans le localStorage.
import availabilityFixture from './fixtures/availability.json'
import pagesFixture from './fixtures/pages.json'
import playlistsFixture from './fixtures/playlists.json'
import { v4 as uuidv4 } from 'uuid'
import type { ForcedAvailability, OrgPage, OrgPageContent, Playlist, PlaylistContent, PlaylistElementClass, ProtoOrganizationRef } from './types'
import { slugify } from '~/utils/headings'

const STORAGE_KEY = 'proto-pages-playlists-v4'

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
  pages: Array<OrgPage>
  availability: Record<string, ForcedAvailability>
  // « Je suis membre de… » : identifiant de l’organisation simulée, ou null (visiteur)
  memberOf: string | null
}

function initialState(): ProtoState {
  return structuredClone({
    playlists: playlistsFixture as Array<Playlist>,
    pages: pagesFixture as unknown as Array<OrgPage>,
    availability: availabilityFixture as Record<string, ForcedAvailability>,
    memberOf: PROTO_ORGANIZATIONS[0]!.id,
  })
}

// Copie profonde de données simples (structuredClone refuse les objets réactifs imbriqués)
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

// Les sections vivent dans extras.sections, comme les extras d’un Topic : l’API pourrait les porter telles quelles.
export function playlistContent(playlist: Playlist): PlaylistContent {
  return {
    name: playlist.name,
    description: playlist.description,
    elements: playlist.elements,
    sections: playlist.extras.sections ?? [],
  }
}

function contentFields(content: PlaylistContent, extras: Playlist['extras']): Pick<Playlist, 'name' | 'description' | 'elements' | 'extras'> {
  return {
    name: content.name,
    description: content.description,
    elements: content.elements,
    extras: { ...extras, sections: content.sections },
  }
}

function matchesOrganization(playlist: Playlist, org: string) {
  return playlist.organization.id === org || playlist.organization.slug === org
}

export function usePrototypeStore() {
  const state = useState<ProtoState>('proto-pages-playlists', initialState)
  const restored = useState('proto-pages-playlists-restored', () => false)
  // Vrai une fois les modifications de démo relues : les écrans d’édition attendent ce moment pour charger leur contenu.
  const ready = useState('proto-pages-playlists-ready', () => false)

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
      ready.value = true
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
      tags: [],
      created_at: now,
      last_modified: now,
      published: publish ? now : null,
      draft: null,
      organization,
      ...contentFields(content, {}),
    }
    state.value.playlists = [...state.value.playlists, playlist]
    return playlist
  }

  function updatePlaylist(id: string, change: (playlist: Playlist) => Partial<Playlist>) {
    state.value.playlists = state.value.playlists.map(p => p.id === id
      ? { ...p, ...change(p), last_modified: new Date().toISOString() }
      : p)
  }

  // Contenu en cours d’édition : le brouillon de version s’il existe, sinon le contenu lui-même
  function editableContent(playlist: Playlist): PlaylistContent {
    return clone(playlist.draft ?? playlistContent(playlist))
  }

  // Brouillon jamais publié : modifié directement (RG-3)
  function saveDraft(id: string, content: PlaylistContent) {
    updatePlaylist(id, p => contentFields(content, p.extras))
  }

  // RG-4 : la modification d’une playlist publiée va dans son brouillon de version, la version en ligne ne change pas
  function saveDraftVersion(id: string, content: PlaylistContent) {
    updatePlaylist(id, () => ({ draft: content }))
  }

  // Publication d’un brouillon, ou du brouillon de version qui remplace la version en ligne (P1.6, P5.2)
  function publish(id: string, content: PlaylistContent) {
    updatePlaylist(id, p => ({ ...contentFields(content, p.extras), draft: null, published: new Date().toISOString() }))
  }

  // P5.2 : abandon du brouillon de version, la version en ligne reste intacte
  function discardDraftVersion(id: string) {
    updatePlaylist(id, () => ({ draft: null }))
  }

  // P5.3 : dépublication ; les modifications en cours deviennent le contenu du brouillon
  function unpublish(id: string) {
    updatePlaylist(id, p => ({ ...(p.draft ? contentFields(p.draft, p.extras) : {}), draft: null, published: null }))
  }

  // P5.4, écart RG-18 : suppression définitive
  function removePlaylist(id: string) {
    state.value.playlists = state.value.playlists.filter(p => p.id !== id)
  }

  // Playlist publiée, quelle que soit son organisation : seule source du bloc playlist (RG-12, RG-17)
  function getPublishedPlaylistById(id: string) {
    const playlist = getPlaylistById(id)
    return playlist?.published ? playlist : null
  }

  // RG-12 : le bloc propose toutes les playlists publiées, de toutes les organisations, jamais les brouillons
  function listAllPublishedPlaylists() {
    return state.value.playlists
      .filter(p => p.published)
      .sort((a, b) => a.organization.name.localeCompare(b.organization.name) || a.name.localeCompare(b.name))
  }

  // Pages d’organisation (P2), même cycle de vie que les playlists (RG-3, RG-4)
  function getPageById(id: string) {
    return state.value.pages.find(p => p.id === id) ?? null
  }

  function pageContent(page: OrgPage): OrgPageContent {
    return clone(page.draft ?? { name: page.name, slug: page.slug, headline: page.headline, blocs: page.blocs })
  }

  function updatePage(id: string, change: (page: OrgPage) => Partial<OrgPage>) {
    state.value.pages = state.value.pages.map(p => p.id === id
      ? { ...p, ...change(p), last_modified: new Date().toISOString() }
      : p)
  }

  // Brouillon jamais publié : modifié directement ; page publiée : brouillon de version (RG-4)
  function savePage(id: string, content: OrgPageContent) {
    updatePage(id, p => p.published ? { draft: content } : { ...content })
  }

  // Vue visiteur : publiées seulement (RG-3, RG-5) ; vue membre : brouillons compris
  function listPages(org: string, { includeDrafts = false } = {}) {
    return state.value.pages
      .filter(p => (p.organization.id === org || p.organization.slug === org) && (includeDrafts || p.published))
      .sort((a, b) => b.last_modified.localeCompare(a.last_modified))
  }

  // P2.5 : page publiée, trouvée par son URL dans l’organisation
  function getPublishedPage(org: string, slug: string) {
    return listPages(org).find(p => p.slug === slug) ?? null
  }

  // RG-13, CL-7 : l’URL d’une page est unique parmi les pages de l’organisation
  function isPageSlugTaken(orgId: string, slug: string, exceptId?: string) {
    return state.value.pages.some(p => p.organization.id === orgId && p.slug === slug && p.id !== exceptId)
  }

  // P2.1-2 : une page naît en brouillon (RG-3) ; ses blocs se composent ensuite dans l’éditeur
  function createPage(organization: ProtoOrganizationRef, content: OrgPageContent): OrgPage {
    const now = new Date().toISOString()
    const page: OrgPage = {
      id: `proto-page-${uuidv4()}`,
      kind: 'page',
      body_type: 'blocs',
      organization,
      created_at: now,
      last_modified: now,
      published: null,
      draft: null,
      ...content,
    }
    state.value.pages = [...state.value.pages, page]
    return page
  }

  // P2.4 : publication d’un brouillon, ou du brouillon de version qui remplace la version en ligne
  function publishPage(id: string, content: OrgPageContent) {
    updatePage(id, () => ({ ...content, draft: null, published: new Date().toISOString() }))
  }

  // P5.2 : abandon du brouillon de version d’une page, la version en ligne reste intacte
  function discardPageDraft(id: string) {
    updatePage(id, () => ({ draft: null }))
  }

  // P5.3 : dépublication ; les modifications en cours deviennent le contenu du brouillon
  function unpublishPage(id: string) {
    updatePage(id, p => ({ ...(p.draft ?? {}), draft: null, published: null }))
  }

  // P5.4, écart RG-18 : suppression définitive
  function removePage(id: string) {
    state.value.pages = state.value.pages.filter(p => p.id !== id)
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

  return { state, ready, isMemberOf, setMemberOf, getPublishedPlaylistById, listAllPublishedPlaylists, getPageById, pageContent, savePage, listPages, getPublishedPage, isPageSlugTaken, createPage, publishPage, discardPageDraft, unpublishPage, removePage, listPlaylists, getPlaylist, getPlaylistById, isSlugTaken, createPlaylist, editableContent, saveDraft, saveDraftVersion, publish, discardDraftVersion, unpublish, removePlaylist, playlistsContaining, forcedAvailability, setForcedAvailability, reset }
}
