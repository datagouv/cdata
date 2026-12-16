import { hasTabularParsingError, isTabularPipelineFormat } from './resources'
import type { Resource } from '../types/resources'
import { useTranslation } from '../composables/useTranslation'

// Every error type, whether diagnosed from the resource's metadata (`none`,
// `unavailable`, `too_large`…) or known only at runtime (the wrapper's own
// `network`, `cors`, `load_failed`, etc.).
export type PreviewErrorType
  = | 'cors'
    | 'network'
    | 'unavailable'
    | 'too_large'
    | 'too_large_unsized'
    | 'malformed'
    | 'unknown'
    | 'load_failed'
    | 'map_load'
    | 'map_generation'
    | 'map_only'
    | 'unsupported_format'
    | 'remote'
    | 'not_analysed'
    | 'none'

// Why a resource has no table, hence neither a tabular preview nor an API.
export type TabularErrorType = Extract<PreviewErrorType, 'unsupported_format' | 'remote' | 'unavailable' | 'too_large' | 'malformed' | 'unknown' | 'not_analysed'>

type PreviewErrorInfo = {
  type: PreviewErrorType
  // Replaces the default "Aperçu indisponible."
  title?: string
  message: string
  userCta?: string
  producerCta?: string
  // Link to the tabular API page, which lists the supported formats and sizes
  showTabularDoc?: boolean
}

const ARCHIVE_FORMATS = /(^|\.)(zip|gz|gzip)$/i

function getUnsupportedFormatMessage(format?: string | null): string {
  const { t } = useTranslation()

  if (!format) return t('Le format de ce fichier est inconnu. L\'aperçu sous forme de tableau et l\'API sont générés uniquement pour les fichiers CSV, XLS, XLSX et Parquet.')
  // Hydra analyses what an archive holds, as long as it is a single file.
  if (ARCHIVE_FORMATS.test(format)) return t('L\'aperçu sous forme de tableau et l\'API sont générés uniquement si cette archive contient un seul fichier CSV, XLS, XLSX ou Parquet.')
  return t('Le format {format} n\'est pas pris en charge. L\'aperçu sous forme de tableau et l\'API sont générés uniquement pour les fichiers CSV, XLS, XLSX et Parquet.', { format: format.toUpperCase() })
}

/**
 * Determine the type of preview error based on resource metadata
 */
export function getPreviewErrorType(resource: Resource): PreviewErrorType {
  const extras = resource.extras

  // A diagnosed availability failure (the robot's check could not reach the
  // file) is the actual cause: like the runtime wrapper (PreviewWrapper), it
  // wins over the size/status heuristics, which would blame the file for
  // not loading.
  if (extras['check:available'] === false) {
    return 'unavailable'
  }

  // Note: there's no CORS branch here on purpose. A blocked origin is only
  // relevant for the fetch-based previews (pdf/json/xml), which detect and
  // diagnose it at runtime in PreviewWrapper (`getResourceCorsStatus`).

  // Check for file too large for tabular formats
  if (extras['analysis:error'] === 'File too large to download' && isTabularPipelineFormat(resource.format)) {
    return 'too_large'
  }

  // Check for tabular parsing errors (malformed).
  if (hasTabularParsingError(resource)) {
    return 'malformed'
  }

  // Check for general analysis errors
  if (extras['analysis:error']) {
    return 'unknown'
  }

  return 'none'
}

/**
 * Why a resource has no table. Only meaningful when it has none (see `useHasTabularData`).
 */
export function getTabularErrorType(resource: Resource, tabularAllowRemote?: boolean): TabularErrorType {
  const extras = resource.extras

  // First: whatever else hydra reports on such a file (e.g. its download size
  // cap), fixing it would not bring a table.
  if (!isTabularPipelineFormat(resource.format) && !extras['analysis:parsing:parsing_table'] && !hasTabularParsingError(resource)) {
    return 'unsupported_format'
  }

  if (!tabularAllowRemote && resource.filetype !== 'file') return 'remote'

  const checkStatus = extras['check:status']
  if (typeof checkStatus === 'number' && checkStatus >= 400) return 'unavailable'

  const errorType = getPreviewErrorType(resource)
  switch (errorType) {
    case 'unavailable':
    case 'too_large':
    case 'malformed':
    case 'unknown':
      return errorType
    default:
      return 'not_analysed'
  }
}

/**
 * The single source of every preview error text and CTA. Callers never build
 * their own sentences: they pass an error type (explicit when they know the cause
 * better than the metadata does) and receive message + CTAs.
 */
export function getPreviewErrorInfoByType(errorType: PreviewErrorType, resource?: Resource, fileType?: string, platform = 'data.gouv.fr'): PreviewErrorInfo {
  // Translated at call time so the strings track the detected locale: the keys
  // are the French texts, like everywhere else in the package (e.g.
  // `getResourceLabel`).
  const { t } = useTranslation()
  const isTabular = isTabularPipelineFormat(resource?.format)

  switch (errorType) {
    case 'cors':
      return {
        type: 'cors',
        message: t('Ce fichier est hébergé sur un site externe qui n’autorise pas son affichage sur {platform}.', { platform }),
        userCta: t('Signaler un problème avec cet aperçu'),
        producerCta: t('Signaler un problème'),
      }

    case 'network':
      return {
        type: 'network',
        message: t('Ce fichier n’a pas pu être chargé.'),
        userCta: t('Signaler un problème avec cet aperçu'),
        producerCta: t('Signaler un problème'),
      }

    case 'unavailable':
      return {
        type: 'unavailable',
        message: t('Ce fichier n’est pas accessible : son adresse ne répond pas ou renvoie une erreur.'),
        userCta: t('Signaler un problème avec cet aperçu'),
        producerCta: t('Signaler un problème'),
      }

    case 'too_large':
    case 'too_large_unsized':
      return {
        type: errorType,
        message: errorType === 'too_large_unsized'
          ? t('La taille de ce fichier est inconnue : il est peut-être trop volumineux pour être prévisualisé.')
          : fileType
            ? t('Ce fichier {fileType} est trop volumineux pour être prévisualisé.', { fileType })
            : isTabular
              ? t('L\'aperçu et l\'API n\'ont pas pu être générés car ce fichier est trop volumineux.')
              : t('Ce fichier est trop volumineux pour être prévisualisé.'),
        // Only tabular-pipeline files can be re-processed server-side with a
        // larger quota: asking for it on a client-side preview (PDF…) is noise.
        userCta: isTabular ? t('Demander l\'aperçu de ce fichier') : '',
        producerCta: isTabular ? t('Demander l\'aperçu de ce fichier') : '',
        showTabularDoc: isTabular,
      }

    case 'malformed':
      return {
        type: 'malformed',
        message: t('L\'aperçu et l\'API n\'ont pas pu être générés car la structure de ce fichier n\'a pas pu être lue.'),
        userCta: '',
        producerCta: t('Signaler un problème'),
      }

    // A runtime failure with no clear CTA
    case 'load_failed':
      return {
        type: 'load_failed',
        message: t('L\'aperçu de ce fichier n\'a pas pu être chargé. Réessayez dans quelques instants.'),
        userCta: '',
        producerCta: '',
      }

    case 'map_load':
      return {
        type: 'map_load',
        title: t('Carte indisponible.'),
        message: t('La carte n\'a pas pu être chargée.'),
        userCta: t('Signaler un problème avec cet aperçu'),
        producerCta: t('Signaler un problème'),
      }

    case 'map_generation':
      return {
        type: 'map_generation',
        title: t('Carte indisponible.'),
        message: t('La carte n\'a pas pu être générée à partir de ce fichier.'),
        userCta: '',
        producerCta: '',
      }

    case 'map_only':
      return {
        type: 'map_only',
        title: t('Aperçu sous forme de carte.'),
        message: t('L\'aperçu de ce fichier se trouve dans l\'onglet « Carte ».'),
        userCta: '',
        producerCta: '',
      }

    case 'unsupported_format':
      return {
        type: 'unsupported_format',
        message: getUnsupportedFormatMessage(resource?.format),
        userCta: '',
        producerCta: '',
        showTabularDoc: true,
      }

    case 'remote':
      return {
        type: 'remote',
        message: t('Ce fichier est hébergé sur un site externe. L\'aperçu sous forme de tableau et l\'API sont générés uniquement pour les fichiers hébergés sur la plateforme.'),
        userCta: '',
        producerCta: '',
      }

    case 'not_analysed':
      return {
        type: 'not_analysed',
        message: t('L\'aperçu et l\'API n\'ont pas été générés car aucune analyse de ce fichier n\'est disponible pour le moment.'),
        userCta: '',
        producerCta: '',
        showTabularDoc: true,
      }

    case 'none':
      return {
        type: 'none',
        message: t('Ce fichier ne peut pas être prévisualisé.'),
        userCta: '',
        producerCta: '',
      }

    case 'unknown':
    default:
      return {
        type: 'unknown',
        message: isTabular
          ? t('L\'aperçu et l\'API n\'ont pas pu être générés à cause d\'une erreur pendant l\'analyse de ce fichier.')
          : t('Une erreur a empêché l\'affichage de ce fichier.'),
        userCta: t('Signaler un problème avec cet aperçu'),
        producerCta: t('Signaler un problème'),
      }
  }
}

/**
 * Get error information for preview failures
 */
export function getPreviewErrorInfo(resource: Resource, fileType?: string): PreviewErrorInfo {
  return getPreviewErrorInfoByType(getPreviewErrorType(resource), resource, fileType)
}

/**
 * The error type to pass as `errorType` to `PreviewError` when a runtime
 * failure occurred but the metadata alone gives no cause: describe a failure
 * rather than claiming the file can't be previewed.
 */
export function getTransientErrorType(resource: Resource): PreviewErrorType | undefined {
  return getPreviewErrorType(resource) === 'none' ? 'load_failed' : undefined
}

/**
 * Check if a resource has any preview error
 */
export function hasPreviewError(resource: Resource): boolean {
  return getPreviewErrorType(resource) !== 'none'
}
