// PROTOTYPE pages-playlists : objets simulés, calqués sur l’API udata pour pouvoir la brancher plus tard.
import type { PageBloc } from '~/types/pages'

export type ProtoOrganizationRef = {
  id: string
  slug: string
  name: string
}

// Page d’organisation ≈ Post de type page avec blocs, appartenant à une organisation (RG-1).
export type OrgPageContent = {
  name: string
  slug: string
  headline: string
  // Couverture, comme celle d’un article : affichée dans la carte de l’onglet « Pages »
  image: string | null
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
