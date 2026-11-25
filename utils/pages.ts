import type { Component } from 'vue'
import { RiBookShelfLine, RiCursorLine, RiDatabase2Line, RiHeading, RiImageLine, RiLayoutColumnLine, RiLayoutGridLine, RiLineChartLine, RiLink, RiListCheck2, RiMarkdownLine, RiTerminalLine } from '@remixicon/vue'
import { v4 as uuidv4 } from 'uuid'
import type { AccordionListBloc, BlocWidth, ButtonBloc, CardBloc, ColumnBloc, ImageBloc, LinksListBloc, MarkdownBloc, ObjectBloc, SectionContentBloc, TitleBloc } from '~/types/pages'
import TitleBlocComponent from '~/components/Pages/TitleBloc.vue'
import MarkdownBlocComponent from '~/components/Pages/MarkdownBloc.vue'
import LinksListBlocComponent from '~/components/Pages/LinksListBloc.vue'
import ButtonBlocComponent from '~/components/Pages/ButtonBloc.vue'
import ImageBlocComponent from '~/components/Pages/ImageBloc.vue'
import CardBlocComponent from '~/components/Pages/CardBloc.vue'
import DatasetBlocComponent from '~/components/Pages/DatasetBloc.vue'
import DataserviceBlocComponent from '~/components/Pages/DataserviceBloc.vue'
import ReuseBlocComponent from '~/components/Pages/ReuseBloc.vue'
import AccordionBlocEditorComponent from '~/components/Pages/AccordionBlocEditor.vue'
import ColumnBlocComponent from '~/components/Pages/ColumnBloc.vue'
// PROTOTYPE pages-playlists : bloc playlist (RG-11, RG-12), icône RiBookShelfLine ci-dessus
import ProtoPlaylistBlocComponent from '~/prototype/components/ProtoPlaylistBloc.vue'
import type { PlaylistBloc } from '~/prototype/types'

// Components rendering the blocs nested in a section, an accordion item or a column.
// Sections are rendered by `EditoBlocs` itself.
export const BLOC_COMPONENTS: Record<string, Component> = {
  TitleBloc: TitleBlocComponent,
  MarkdownBloc: MarkdownBlocComponent,
  LinksListBloc: LinksListBlocComponent,
  ButtonBloc: ButtonBlocComponent,
  ImageBloc: ImageBlocComponent,
  CardBloc: CardBlocComponent,
  DatasetBloc: DatasetBlocComponent,
  DataserviceBloc: DataserviceBlocComponent,
  ReuseBloc: ReuseBlocComponent,
  AccordionListBloc: AccordionBlocEditorComponent,
  ColumnBloc: ColumnBlocComponent,
  PlaylistBloc: ProtoPlaylistBlocComponent, // PROTOTYPE pages-playlists
}

// Width of an object bloc once picked: reuses fit three per row, the others two.
export const OBJECT_WIDTH: Record<ObjectBloc['class'], BlocWidth> = {
  DatasetBloc: '1/2',
  DataserviceBloc: '1/2',
  ReuseBloc: '1/3',
}

// Name of a bloc in the editor, on the tab shown when it is hovered.
export function useBlocLabels(): Record<string, string> {
  const { t } = useTranslation()
  return {
    SectionBloc: t('Section'),
    ButtonBloc: t('Bouton'),
    ImageBloc: t('Image'),
    CardBloc: t('Carte'),
    AccordionListBloc: t('Accordéon'),
    AccordionItem: t('Élément'),
    ColumnBloc: t('Colonne'),
    TitleBloc: t('Titre'),
    MarkdownBloc: t('Texte'),
    LinksListBloc: t('Liens'),
    ExploreBloc: t('Explorateur'),
    DatasetBloc: t('Jeu de données'),
    DataserviceBloc: t('API'),
    ReuseBloc: t('Réutilisation'),
    PlaylistBloc: t('Playlist'), // PROTOTYPE pages-playlists
  }
}

// A choice of the "add" menu, by the class of the bloc it adds.
export type BlocChoice = {
  icon: Component
  name: string
  description: string
} & (
  | { key: Exclude<SectionContentBloc['class'], ObjectBloc['class']>, create: () => Exclude<SectionContentBloc, ObjectBloc> }
  // Objects are picked in a selector before their blocs can be built.
  | { key: ObjectBloc['class'] }
)

export function useBlocChoices() {
  const { t } = useTranslation()

  return {
    TitleBloc: {
      key: 'TitleBloc',
      icon: RiHeading,
      name: t('Titre'),
      description: t('Titre et sous-titre'),
      create: (): TitleBloc => ({ class: 'TitleBloc', id: uuidv4(), width: null, title: t('Titre'), subtitle: null }),
    },
    MarkdownBloc: {
      key: 'MarkdownBloc',
      icon: RiMarkdownLine,
      name: t('Texte'),
      description: t('Ajouter du contenu texte riche'),
      create: (): MarkdownBloc => ({ class: 'MarkdownBloc', id: uuidv4(), width: null, content: '' }),
    },
    LinksListBloc: {
      key: 'LinksListBloc',
      icon: RiLink,
      name: t('Liens'),
      description: t('Mettre en avant quelques liens'),
      create: (): LinksListBloc => ({ class: 'LinksListBloc', id: uuidv4(), width: null, links: [] }),
    },
    ButtonBloc: {
      key: 'ButtonBloc',
      icon: RiCursorLine,
      name: t('Bouton'),
      description: t('Un lien mis en avant par un bouton'),
      // Saved as soon as added: its URL is required, the home page of the site until changed.
      create: (): ButtonBloc => ({ class: 'ButtonBloc', id: uuidv4(), width: null, title: t('Titre du bouton'), url: '/' }),
    },
    ImageBloc: {
      key: 'ImageBloc',
      icon: RiImageLine,
      name: t('Image'),
      description: t('Une illustration, à côté d\'un titre par exemple'),
      // Without its image until one is uploaded, see `withoutEmptyBlocs`.
      create: (): ImageBloc => ({ class: 'ImageBloc', id: uuidv4(), width: null, image: '', alt: null }),
    },
    CardBloc: {
      key: 'CardBloc',
      icon: RiLayoutGridLine,
      name: t('Carte'),
      description: t('Un lien vers une page, avec une image et une description'),
      // Saved as soon as added, like the button: its URL is required.
      create: (): CardBloc => ({ class: 'CardBloc', id: uuidv4(), width: '1/4', title: t('Titre de la carte'), url: '/', description: null, image: null }),
    },
    AccordionListBloc: {
      key: 'AccordionListBloc',
      icon: RiListCheck2,
      name: t('Accordéon'),
      description: t('Liste dépliable de contenus (FAQ, etc.)'),
      create: (): AccordionListBloc => ({ class: 'AccordionListBloc', id: uuidv4(), width: null, items: [] }),
    },
    ColumnBloc: {
      key: 'ColumnBloc',
      icon: RiLayoutColumnLine,
      name: t('Colonne'),
      description: t('Empiler des blocs à côté des autres, un titre et son texte à côté d\'une image par exemple'),
      // Half of the row, to leave room beside it; without blocs until some are added to it,
      // see `withoutEmptyBlocs`.
      create: (): ColumnBloc => ({ class: 'ColumnBloc', id: uuidv4(), width: '1/2', blocs: [] }),
    },
    DatasetBloc: {
      key: 'DatasetBloc',
      icon: RiDatabase2Line,
      name: t('Jeux de données'),
      description: t('Mettre en avant des jeux de données'),
    },
    DataserviceBloc: {
      key: 'DataserviceBloc',
      icon: RiTerminalLine,
      name: t('API'),
      description: t('Mettre en avant des API'),
    },
    ReuseBloc: {
      key: 'ReuseBloc',
      icon: RiLineChartLine,
      name: t('Réutilisations'),
      description: t('Mettre en avant des réutilisations'),
    },
    // PROTOTYPE pages-playlists : la playlist est choisie dans le bloc, parmi toutes les playlists publiées (RG-12)
    PlaylistBloc: {
      key: 'PlaylistBloc',
      icon: RiBookShelfLine,
      name: t('Playlist'),
      description: t('Intégrer une playlist publiée, de votre organisation ou d’une autre'),
      create: (): PlaylistBloc => ({ class: 'PlaylistBloc', id: uuidv4(), width: null, playlist: null }),
    } as unknown as BlocChoice,
  } satisfies Record<string, BlocChoice>
}
