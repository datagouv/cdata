// PROTOTYPE pages-playlists : objets simulés, calqués sur l’API udata pour pouvoir la brancher plus tard.
// Playlist ≈ TopicV2, PlaylistElement ≈ TopicElement (+ Dataservice, + élément orphelin).
import type { DatasetV2, Dataservice, Reuse, TopicElement, TopicV2 } from '@datagouv/components-next'
import type { PageBloc } from '~/types/pages'

export type ProtoOrganizationRef = {
  id: string
  slug: string
  name: string
}

export type PlaylistElementClass = 'Dataset' | 'Dataservice' | 'Reuse'

// Section d’une playlist : un titre et une description pour regrouper des éléments.
// Rangées dans Playlist.extras.sections ; chaque élément pointe vers la sienne par extras.section
// (même principe que extras.ecospheres.group sur ecologie.data.gouv.fr, avec en plus titre et description).
export type PlaylistSection = {
  id: string
  title: string
  description: string
}

export type PlaylistElement = Omit<TopicElement, 'element' | 'extras'> & {
  // null : objet supprimé côté udata (référence perdue)
  element: { class: PlaylistElementClass, id: string } | null
  extras: { section?: string | null } & Record<string, unknown>
}

export type PlaylistContent = Pick<TopicV2, 'name' | 'description'> & {
  elements: Array<PlaylistElement>
  sections: Array<PlaylistSection>
}

export type Playlist = Pick<TopicV2, 'id' | 'slug' | 'name' | 'description' | 'tags' | 'created_at' | 'last_modified'> & {
  organization: ProtoOrganizationRef
  elements: Array<PlaylistElement>
  extras: { sections?: Array<PlaylistSection> } & Record<string, unknown>
  // État (RG-3) : date de publication, ou null pour un brouillon. Calqué sur Post.published.
  published: string | null
  // Brouillon de version d’un contenu publié (RG-4), visible des seuls membres.
  draft: PlaylistContent | null
}

// Disponibilité forcée pour la démonstration P6, sur des objets réels.
export type ForcedAvailability = 'deleted' | 'private' | 'archived'

export type ResolvedObject
  = | { class: 'Dataset', object: DatasetV2 }
    | { class: 'Dataservice', object: Dataservice }
    | { class: 'Reuse', object: Reuse }

export type ResolvedElement = {
  element: PlaylistElement
  // available : affiché ; unavailable : masqué aux visiteurs, signalé aux membres (RG-16)
  state: 'loading' | 'available' | 'unavailable'
  resolved: ResolvedObject | null
}

// Bloc playlist des pages (RG-11, RG-12) : une référence vers la playlist, résolue à l’affichage
// vers sa version publiée en cours (CL-14), et non une copie comme DatasetBloc.
export type PlaylistBloc = {
  class: 'PlaylistBloc'
  id: string
  width: null
  playlist: { id: string } | null
}

// Page d’organisation ≈ Post de type page avec blocs, appartenant à une organisation (RG-1).
export type OrgPageContent = {
  name: string
  slug: string
  headline: string
  blocs: Array<PageBloc>
}

export type OrgPage = OrgPageContent & {
  id: string
  kind: 'page'
  body_type: 'blocs'
  organization: ProtoOrganizationRef
  created_at: string
  last_modified: string
  // RG-3 : date de publication, ou null pour un brouillon
  published: string | null
  // RG-4 : brouillon de version d’une page publiée
  draft: OrgPageContent | null
}
