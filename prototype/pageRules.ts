// PROTOTYPE pages-playlists : règles des métadonnées d’une page (RG-10, RG-13, CL-7).
import type { TranslationFunction } from '@datagouv/components-next'
import type { OrgPageContent } from './types'
import { slugify } from '~/utils/headings'

export type PageErrors = { name?: string, slug?: string, headline?: string }

type Check = {
  t: TranslationFunction
  isSlugTaken: (slug: string) => boolean
}

// Enregistrer : un titre et une URL libre suffisent. Publier : titre, URL et description obligatoires (RG-10).
export function checkPage(content: OrgPageContent, { forPublish }: { forPublish: boolean }, { t, isSlugTaken }: Check): PageErrors {
  const errors: PageErrors = {}
  if (!content.name.trim()) errors.name = t('Le titre est obligatoire.')
  const slug = slugify(content.slug)
  if (!slug) errors.slug = t('L’URL est obligatoire.')
  // CL-7, écart : refus avec un message explicite
  else if (isSlugTaken(slug)) errors.slug = t('Une autre page de votre organisation utilise déjà l’adresse « {slug} ». Choisissez-en une autre.', { slug })
  if (forPublish && !content.headline.trim()) errors.headline = t('La description est obligatoire pour publier la page.')
  return errors
}

export function cleanPage(content: OrgPageContent): OrgPageContent {
  return { ...content, name: content.name.trim(), slug: slugify(content.slug), headline: content.headline.trim() }
}

// RG-17, CL-4 : blocs playlist d’une page dont la playlist n’est plus publiée (dépubliée ou supprimée).
// Parcourt les sections et les colonnes, quelle que soit leur profondeur.
export function playlistBlocsWithoutPublishedPlaylist(blocs: Array<unknown>, isPublished: (playlistId: string) => boolean): number {
  let count = 0
  for (const bloc of blocs as Array<{ class?: string, playlist?: { id: string } | null, blocs?: Array<unknown> }>) {
    if (bloc.class === 'PlaylistBloc' && bloc.playlist && !isPublished(bloc.playlist.id)) count++
    if (Array.isArray(bloc.blocs)) count += playlistBlocsWithoutPublishedPlaylist(bloc.blocs, isPublished)
  }
  return count
}
