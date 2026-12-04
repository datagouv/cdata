// PROTOTYPE pages-playlists : store simulé, aucune écriture sur l’API réelle.
// Initialisé par les fixtures, les modifications de démo sont gardées dans le localStorage.
import pagesFixture from './fixtures/pages.json'
import { v4 as uuidv4 } from 'uuid'
import type { OrgPage, OrgPageContent, ProtoOrganizationRef } from './types'

// Clé propre à cette branche : les données des autres prototypes, de forme différente, ne sont pas relues.
const STORAGE_KEY = 'proto-pages-v1'

// Empreinte des données de démo : quand elles changent (nouveau scénario, nouveaux blocs), les modifications
// gardées dans un navigateur ne sont plus relues, pour que chacun voie la même démonstration.
const FIXTURE_VERSION = String([...JSON.stringify(pagesFixture)].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 0))

// Organisations du scénario, proposées dans « Je suis membre de… »
export const PROTO_ORGANIZATIONS: Array<ProtoOrganizationRef> = [
  { id: '54da1f52c751df59f7467389', slug: 'grand-poitiers-open-data', name: 'Grand Poitiers Open Data' },
  { id: '534fff91a3a7292c64a77f53', slug: 'ministere-de-linterieur', name: 'Ministère de l’Intérieur' },
  { id: '534fff81a3a7292c64a77e5c', slug: 'institut-national-de-la-statistique-et-des-etudes-economiques-insee', name: 'Insee' },
]

export function findProtoOrganization(org: string) {
  return PROTO_ORGANIZATIONS.find(o => o.id === org || o.slug === org) ?? null
}

type ProtoState = {
  pages: Array<OrgPage>
  // « Je suis membre de… » : identifiant de l’organisation simulée, ou null (visiteur)
  memberOf: string | null
}

function initialState(): ProtoState {
  return structuredClone({
    pages: pagesFixture as unknown as Array<OrgPage>,
    memberOf: PROTO_ORGANIZATIONS[0]!.id,
  })
}

// Copie profonde de données simples (structuredClone refuse les objets réactifs imbriqués)
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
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
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
        // Les modifications enregistrées avant un changement des données de démo sont abandonnées
        if (saved?.fixture === FIXTURE_VERSION && saved.state) state.value = saved.state
      }
      catch {
        // stockage indisponible : on garde les fixtures
      }
      ready.value = true
      // Portée détachée : la sauvegarde survit au démontage du composant qui a ouvert le store.
      effectScope(true).run(() => watch(state, (value) => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ fixture: FIXTURE_VERSION, state: value }))
        }
        catch {
          // stockage indisponible : les modifications restent en mémoire
        }
      }, { deep: true }))
    })
  }

  // Pages d’organisation (P2) : brouillon, publication et brouillon de version (RG-3, RG-4)
  function getPageById(id: string) {
    return state.value.pages.find(p => p.id === id) ?? null
  }

  function pageContent(page: OrgPage): OrgPageContent {
    return clone(page.draft ?? { name: page.name, slug: page.slug, headline: page.headline, image: page.image ?? null, blocs: page.blocs })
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

  // RG-2 : seuls les membres de l’organisation gèrent ses pages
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

  return { state, ready, isMemberOf, setMemberOf, getPageById, pageContent, savePage, listPages, getPublishedPage, isPageSlugTaken, createPage, publishPage, discardPageDraft, unpublishPage, removePage, reset }
}
