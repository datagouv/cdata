import { useTranslation } from '../composables/useTranslation'
import type { Activity, ActivityActor, ActivityKey } from '../types/activity'

export function getActivityTranslation(activity: Activity): string {
  const { t } = useTranslation()

  // Simple mapping of activity keys to human-readable text
  const translations: Record<ActivityKey, string> = {
    'dataset:created': t('a créé le jeu de données'),
    'dataset:updated': t('a mis à jour le jeu de données'),
    'dataset:deleted': t('a supprimé le jeu de données'),
    'dataset:discussed': t('a discuté du jeu de données'),
    'dataset:followed': t('suit le jeu de données'),
    'dataset:resource:added': t('a ajouté la ressource'),
    'dataset:resource:updated': t('a mis à jour la ressource'),
    'dataset:resource:deleted': t('a supprimé la ressource'),
    'dataservice:created': t('a créé le service de données'),
    'dataservice:updated': t('a mis à jour le service de données'),
    'dataservice:deleted': t('a supprimé le service de données'),
    'dataservice:discussed': t('a discuté du service de données'),
    'dataservice:followed': t('suit le service de données'),
    'organization:created': t('a créé l\'organisation'),
    'organization:updated': t('a mis à jour l\'organisation'),
    'organization:followed': t('suit l\'organisation'),
    'reuse:created': t('a créé la réutilisation'),
    'reuse:updated': t('a mis à jour la réutilisation'),
    'reuse:deleted': t('a supprimé la réutilisation'),
    'reuse:discussed': t('a discuté de la réutilisation'),
    'reuse:followed': t('suit la réutilisation'),
    'user:followed': t('suit l\'utilisateur'),
    'user:permissions': t('a modifié les droits de'),
    'organization:member_permissions': t('a modifié les droits de'),
    'organization:assignments': t('a modifié les affectations de'),
    'api_token:created': t('a créé une clé d’API de service'),
    'api_token:revoked': t('a révoqué une clé d’API de service'),
    'topic:created': t('a créé la thématique'),
    'topic:updated': t('a mis à jour la thématique'),
    'topic:element:created': t('a ajouté un élément à la thématique'),
    'topic:element:updated': t('a modifié un élément de la thématique'),
    'topic:element:deleted': t('a retiré un élément de la thématique'),
  }

  return translations[activity.key] || activity.label || activity.key
}

/**
 * `changes` holds the model attribute paths the backend recorded, which are neither
 * translated nor meant to be read as is.
 */
function getChangeLabels(): Record<string, string> {
  const { t } = useTranslation()

  return {
    // Shared across the models an activity can be about
    'title': t('Titre'),
    'name': t('Nom'),
    'acronym': t('Sigle'),
    'slug': t('Identifiant d\'URL'),
    'description': t('Description'),
    'description_short': t('Description courte'),
    'tags': t('Mots-clés'),
    'license': t('Licence'),
    'private': t('Visibilité'),
    'featured': t('Mise en avant'),
    'badges': t('Badges'),
    'owner': t('Propriétaire'),
    'organization': t('Organisation'),
    'archived': t('Archivage'),
    'archived_at': t('Archivage'),
    'archived_reason': t('Motif d\'archivage'),
    'deleted': t('Suppression'),
    'deleted_at': t('Suppression'),
    'extras': t('Données supplémentaires'),
    'url': t('URL'),
    'created_at': t('Date de création'),
    'created_at_internal': t('Date de création'),
    'last_modified_internal': t('Date de modification'),
    'spatial': t('Couverture géographique'),
    'spatial.zones': t('Couverture géographique (zones)'),
    'spatial.geom': t('Couverture géographique (tracé)'),
    'spatial.granularity': t('Granularité géographique'),
    'contact_points': t('Points de contact'),

    // Dataset
    'frequency': t('Fréquence de mise à jour'),
    'frequency_date': t('Date de prochaine mise à jour'),
    'temporal_coverage': t('Couverture temporelle'),
    'schema': t('Schéma'),
    'last_update': t('Date de dernière mise à jour'),
    'access_type': t('Type d\'accès'),
    'access_audiences': t('Publics concernés'),
    'access_type_reason_category': t('Motif de restriction d\'accès'),

    // Reuse
    'type': t('Type'),
    'image': t('Image'),
    'datasets': t('Jeux de données'),
    'dataservices': t('Services de données'),
    'topic': t('Thématique'),

    // Organization
    'image_url': t('Logo'),
    'logo': t('Logo'),
    'business_number_id': t('Numéro SIRET'),
    'presentation_blocs': t('Blocs de présentation'),
    'presentation_blocs_published_at': t('Publication des blocs de présentation'),
    'members': t('Membres'),
    'teams': t('Équipes'),
    'zone': t('Zone'),

    // Dataservice
    'base_api_url': t('URL de base de l\'API'),
    'machine_documentation_url': t('Documentation machine'),
    'technical_documentation_url': t('Documentation technique'),
    'business_documentation_url': t('Documentation fonctionnelle'),
    'rate_limiting': t('Limitation de débit'),
    'rate_limiting_url': t('URL de la limitation de débit'),
    'availability': t('Disponibilité'),
    'availability_url': t('URL de la disponibilité'),
    'format': t('Format'),
    'uri': t('URI'),
    'issued_at': t('Date de publication'),
    'modified_at': t('Date de modification'),
    'metadata_modified_at': t('Date de modification des métadonnées'),
    'backend': t('Moissonnage : connecteur'),
    'domain': t('Moissonnage : domaine'),
    'source_id': t('Moissonnage : identifiant de la source'),
    'source_url': t('Moissonnage : URL de la source'),
    'remote_id': t('Moissonnage : identifiant distant'),
    'remote_url': t('Moissonnage : URL distante'),

    // Resource
    'filetype': t('Type de fichier'),
    'checksum': t('Somme de contrôle'),
    'filesize': t('Taille du fichier'),
    'mime': t('Type MIME'),
    'preview_url': t('URL de prévisualisation'),
    'harvest': t('Moissonnage'),

    // Topic
    'color': t('Couleur'),
    'elements': t('Éléments'),
  }
}

/**
 * The same attribute name can mean different things depending on what the activity is
 * about, `related_to_kind` being what tells them apart.
 */
const CHANGE_LABELS_BY_KIND: Record<string, Record<string, string>> = {
  Organization: { url: 'Site web' },
}

export function getActivityChangeLabel(activity: Activity, change: string): string {
  const { t } = useTranslation()
  const perKind = CHANGE_LABELS_BY_KIND[activity.related_to_kind]?.[change]
  if (perKind) return t(perKind)

  const labels = getChangeLabels()
  // An embedded attribute the backend reports on its own (`spatial.zones`) falls back
  // to the label of the attribute holding it rather than to its raw path.
  return labels[change] ?? labels[change.split('.')[0]!] ?? change
}

/**
 * How a sentence names a field, with its article: "a modifié la licence et les
 * mots-clés" says in one line what a label and a list would say in two. Only the fields
 * read on their own have one; any other leaves the sentence to its general wording and
 * the detail to name them.
 */
function getChangePhrases(): Record<string, string> {
  const { t } = useTranslation()

  return {
    title: t('le titre'),
    name: t('le nom'),
    acronym: t('le sigle'),
    description: t('la description'),
    description_short: t('la description courte'),
    tags: t('les mots-clés'),
    license: t('la licence'),
    private: t('la visibilité'),
    owner: t('le propriétaire'),
    organization: t('l\'organisation'),
    spatial: t('la couverture géographique'),
    contact_points: t('les points de contact'),
    frequency: t('la fréquence de mise à jour'),
    temporal_coverage: t('la couverture temporelle'),
    schema: t('le schéma'),
    access_type: t('le type d\'accès'),
    type: t('le type'),
    image: t('l\'image'),
    datasets: t('les jeux de données'),
    dataservices: t('les services de données'),
    topic: t('la thématique'),
    logo: t('le logo'),
    image_url: t('le logo'),
  }
}

/** The field with its article, or nothing when it has none to be named by in a sentence. */
export function getActivityChangePhrase(activity: Activity, change: string): string | undefined {
  if (CHANGE_LABELS_BY_KIND[activity.related_to_kind]?.[change]) return undefined
  return getChangePhrases()[change]
}

/**
 * The keys that change the object or its resources. Following and discussing leave the
 * object as it was, and listed among its edits they bury the history it is about.
 */
export const MODIFICATION_ACTIVITY_KEYS: Array<ActivityKey> = [
  'dataset:created', 'dataset:updated', 'dataset:deleted',
  'dataset:resource:added', 'dataset:resource:updated', 'dataset:resource:deleted',
  'dataservice:created', 'dataservice:updated', 'dataservice:deleted',
  'organization:created', 'organization:updated',
  'reuse:created', 'reuse:updated', 'reuse:deleted',
  'topic:created', 'topic:updated',
]

/**
 * A run of edits one actor made in one sitting, read as a single editing session. The
 * activities keep the order the API sent them in, newest first.
 */
export type ActivityGroup = {
  actor: ActivityActor
  activities: Array<Activity>
  /**
   * The earlier sessions that did exactly the same, newest first: a robot refreshing the
   * same files every morning reads as one entry rather than a page of identical ones.
   */
  repeats?: Array<Array<Activity>>
}

/**
 * The keys that may be folded into a session; creating the object stays on its own. A
 * deletion folds in too: the old history often deletes and edits again within a minute,
 * which reads as one manipulation, not a dozen entries.
 */
function isEdit(activity: Activity) {
  return MODIFICATION_ACTIVITY_KEYS.includes(activity.key) && !activity.key.endsWith(':created')
}

function actorKey(actor: ActivityActor) {
  return `${actor.class}:${actor.id}`
}

/** Past this long without an edit, the next one starts another session. */
const SESSION_PAUSE_MS = 2 * 60 * 60 * 1000

/**
 * What a session did, leaving out what changes on every run without saying anything
 * new (titles carrying a date, the size of a new file): two sessions with the same
 * signature read the same.
 */
export function sessionSignature(activities: Array<Activity>): string {
  const byResource = new Map<string, Array<Activity>>()
  const parts = new Set<string>()
  for (const activity of activities) {
    const id = activity.extras.resource_id
    if (id) byResource.set(id, [...(byResource.get(id) ?? []), activity])
    else parts.add(`${activity.key}|${[...(activity.changes ?? [])].sort().join(',')}`)
  }
  for (const [id, resourceActivities] of byResource) {
    const keys = resourceActivities.map(activity => activity.key)
    const action = keys.find(key => key.endsWith(':deleted')) ?? keys.find(key => key.endsWith(':added'))
    if (action) {
      parts.add(`${id}|${action}`)
      continue
    }
    const replaced = resourceActivities.some(isFileReplacement)
    const fields = new Set(resourceActivities.flatMap(resourceMetadataChanges))
    parts.add(`${id}|${replaced ? 'file' : 'update'}|${[...fields].sort().join(',')}`)
  }
  return [...parts].sort().join(';')
}

/**
 * Folds consecutive edits by the same actor on the same object into one group, as long
 * as they come on the same day and at most two hours apart. Consecutive groups
 * doing the same thing are then folded into the newest one, as its repeats.
 */
export function groupActivities(activities: Array<Activity>, calendar = new Intl.DateTimeFormat('sv-SE')): Array<ActivityGroup> {
  const groups: Array<ActivityGroup> = []
  for (const activity of activities) {
    const last = groups.at(-1)
    const previous = last?.activities.at(-1)
    if (
      last && previous
      && isEdit(activity) && isEdit(previous)
      && actorKey(last.actor) === actorKey(activity.actor)
      && previous.related_to_id === activity.related_to_id
      && Date.parse(previous.created_at) - Date.parse(activity.created_at) <= SESSION_PAUSE_MS
      && calendar.format(Date.parse(previous.created_at)) === calendar.format(Date.parse(activity.created_at))
    ) {
      last.activities.push(activity)
    }
    else {
      groups.push({ actor: activity.actor, activities: [activity] })
    }
  }
  return foldRepeats(groups)
}

function foldRepeats(groups: Array<ActivityGroup>): Array<ActivityGroup> {
  const folded: Array<ActivityGroup> = []
  let signature = ''
  for (const group of groups) {
    const current = folded.at(-1)
    const groupSignature = sessionSignature(group.activities)
    if (
      current
      && group.activities.every(isEdit)
      && current.activities.every(isEdit)
      && actorKey(current.actor) === actorKey(group.actor)
      && current.activities[0]!.related_to_id === group.activities[0]!.related_to_id
      && signature === groupSignature
    ) {
      current.repeats = [...(current.repeats ?? []), group.activities]
    }
    else {
      folded.push({ ...group })
      signature = groupSignature
    }
  }
  return folded
}

// OAuth applications can relay interactive edits on behalf of their users.
export function isAutomatedActor(actor: ActivityActor): boolean {
  return actor.class === 'HarvestSource' || actor.class === 'ApiToken'
}

/**
 * The fields a new file changes all at once, which say nothing more than "file
 * replaced". The title goes with them: it usually follows the new file's name, and the
 * row shows the resource under its newest title anyway.
 */
const FILE_CHANGE_FIELDS = ['url', 'checksum', 'filesize', 'mime', 'title']

export function resourceMetadataChanges(activity: Activity): Array<string> {
  const changes = activity.changes ?? []
  return isFileReplacement(activity) ? changes.filter(field => !FILE_CHANGE_FIELDS.includes(field)) : changes
}

/** The fields archiving or unarchiving an object changes. */
export const ARCHIVE_FIELDS = ['archived', 'archived_at', 'archived_reason']

/**
 * The size and checksum of a remote link are editable metadata. A change to
 * either alone is not enough to infer that a new file was uploaded.
 */
export function isFileReplacement(activity: Activity): boolean {
  if (activity.key !== 'dataset:resource:updated') return false
  const fields = activity.changes ?? []
  return ['url', 'checksum', 'filesize'].filter(field => fields.includes(field)).length >= 2
}
