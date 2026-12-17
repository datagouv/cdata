// PROTOTYPE pages-playlists : règles des métadonnées d’une page (RG-10, RG-13).
import type { TranslationFunction } from '@datagouv/components-next'
import type { OrgPageContent } from './types'
import { slugify } from '~/utils/headings'

export type PageErrors = { name?: string, headline?: string }

// Écart RG-13, CL-7 : l’adresse n’est pas saisie. Elle reprend le titre, suivi d’un suffixe aléatoire
// qui la rend unique : plus de conflit entre deux pages du même nom. Fixée à la création, elle ne change plus.
export function randomSlugSuffix() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % alphabet.length]).join('')
}

export function pageSlug(name: string, suffix: string) {
  return `${slugify(name) || 'page'}-${suffix}`
}

// Enregistrer : un titre suffit. Publier : titre et description obligatoires (RG-10).
export function checkPage(content: OrgPageContent, { forPublish }: { forPublish: boolean }, { t }: { t: TranslationFunction }): PageErrors {
  const errors: PageErrors = {}
  if (!content.name.trim()) errors.name = t('Le titre est obligatoire.')
  if (forPublish && !content.headline.trim()) errors.headline = t('La description est obligatoire pour publier la page.')
  return errors
}

export function cleanPage(content: OrgPageContent): OrgPageContent {
  return { ...content, name: content.name.trim(), headline: content.headline.trim() }
}
