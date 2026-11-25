// PROTOTYPE pages-playlists : adapte une playlist à TopicCard (datagouv-components), sans nouveau composant visuel.
import type { Organization, TopicV2 } from '@datagouv/components-next'
import type { Playlist, PlaylistElementClass } from './types'

export type PlaylistAsTopic = TopicV2 & {
  nb_datasets?: number
  nb_dataservices?: number
  nb_reuses?: number
}

// Compteurs de la vue visiteur : sans les éléments indisponibles (RG-16), sans les compteurs nuls.
// Seuls les états forcés de la démo sont connus ici, sans interroger l’API pour chaque élément.
export function playlistAsTopic(playlist: Playlist, organization: Organization, isHidden: (cls: PlaylistElementClass, id: string) => boolean): PlaylistAsTopic {
  const count = (cls: PlaylistElementClass) => playlist.elements.filter(e => e.element?.class === cls && !isHidden(cls, e.element.id)).length || undefined
  const page = `/organizations/${organization.slug}/playlists/${playlist.slug}`
  return {
    id: playlist.id,
    name: playlist.name,
    slug: playlist.slug,
    description: playlist.description,
    tags: playlist.tags,
    extras: playlist.extras,
    created_at: playlist.created_at,
    last_modified: playlist.last_modified,
    featured: false,
    private: false,
    page,
    uri: page,
    elements: { rel: 'subsection', href: '', type: 'GET', total: playlist.elements.length },
    organization,
    owner: null,
    nb_datasets: count('Dataset'),
    nb_dataservices: count('Dataservice'),
    nb_reuses: count('Reuse'),
    // L’organisation complète est passée là où TopicV2 attend une référence : TopicCard s’en accommode.
  } as unknown as PlaylistAsTopic
}
