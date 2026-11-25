// PROTOTYPE pages-playlists : regroupement des éléments d’une playlist par section.
// Les éléments restent une liste à plat (comme les TopicElement) ; extras.section dit à quelle section chacun appartient.
import type { PlaylistElement, PlaylistSection } from './types'

export type ElementGroup<T> = {
  // null : éléments sans section, affichés avant la première section
  section: PlaylistSection | null
  items: Array<T>
}

export function groupBySection<T>(items: Array<T>, sections: Array<PlaylistSection>, elementOf: (item: T) => PlaylistElement): Array<ElementGroup<T>> {
  const known = new Set(sections.map(s => s.id))
  const sectionOf = (item: T) => {
    const id = elementOf(item).extras?.section
    return id && known.has(id) ? id : null
  }
  const loose = items.filter(item => sectionOf(item) === null)
  return [
    ...(loose.length || !sections.length ? [{ section: null, items: loose }] : []),
    ...sections.map(section => ({ section, items: items.filter(item => sectionOf(item) === section.id) })),
  ]
}

// Liste à plat dans l’ordre d’affichage : sans section, puis chaque section dans son ordre.
export function flattenGroups(groups: Array<ElementGroup<PlaylistElement>>): Array<PlaylistElement> {
  return groups.flatMap(group => group.items.map(element => ({
    ...element,
    extras: { ...element.extras, section: group.section?.id ?? null },
  })))
}
