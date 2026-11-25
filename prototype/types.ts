// PROTOTYPE pages-playlists : objets simulés, calqués sur l’API udata pour pouvoir la brancher plus tard.
// Playlist ≈ TopicV2, PlaylistElement ≈ TopicElement (+ Dataservice, + élément orphelin).
import type { DatasetV2, Dataservice, Reuse, TopicElement, TopicV2 } from '@datagouv/components-next'

export type ProtoOrganizationRef = {
  id: string
  slug: string
  name: string
}

export type PlaylistElementClass = 'Dataset' | 'Dataservice' | 'Reuse'

export type PlaylistElement = Omit<TopicElement, 'element'> & {
  // null : objet supprimé côté udata (référence perdue)
  element: { class: PlaylistElementClass, id: string } | null
}

export type PlaylistContent = Pick<TopicV2, 'name' | 'description'> & {
  elements: Array<PlaylistElement>
}

export type Playlist = Pick<TopicV2, 'id' | 'slug' | 'name' | 'description' | 'tags' | 'extras' | 'created_at' | 'last_modified'> & {
  organization: ProtoOrganizationRef
  elements: Array<PlaylistElement>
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
