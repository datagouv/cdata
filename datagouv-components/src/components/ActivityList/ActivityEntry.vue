<template>
  <!-- In an ordered list, which the DSFR numbers through `::marker` whatever the list
       style: the order is told to a screen reader, not drawn. -->
  <li
    class="@container [&::marker]:content-none"
    tabindex="-1"
    data-activity-entry
  >
    <!-- The date follows the sentence, in gray, rather than sitting in a column of
         its own far on the right where the eye loses the line. It has
         no separator: a dot would open the line when the date wraps, the gray already
         sets it apart. A recent one is worded from now. The sentence hangs past the
         avatar: its next lines start under the name, where the detail does. -->
    <div class="pl-5 -indent-5 text-sm/6 text-gray-title">
      <!-- The spacing sits on a wrapper: passed down to ActivityActor, whose root
           changes with the kind of actor, it is lost in the server render of a token.
           The wrapper also resets the hanging indent, which the avatar and name inherit.
           Words are parted by real spaces, not margins: a screen reader or a copy reads
           "Marie Dupont a modifié", not "Marie Duponta modifié". A robot is told apart
           by the badge that follows its name ("via API", "Moissonnage"). -->
      <span class="indent-0"><ActivityActor
        :actor="group.actor"
        :size="16"
        inline
      /></span>{{ ' ' }}<slot
        v-if="!isSession"
        name="activity"
        :activity="first"
        :resource="resources[0]"
      >
        <template v-if="resources[0]">
          {{ resourceSentence(resources[0]) }}
          <ActivityResourceName :resource="resources[0]" />
        </template>
        <template v-else>
          {{ objectSentence([first]) }}
        </template>
      </slot>
      <template v-else-if="headlineResource">
        {{ resourceSentence(headlineResource) }}
        <ActivityResourceName :resource="headlineResource" />
      </template>
      <template v-else>
        {{ summary }}
      </template>{{ ' ' }}<span class="indent-0 whitespace-nowrap text-[13px] text-gray-medium">
        <TranslationT
          v-if="repeatCount && oldestDay === newestDay"
          keypath="{count} fois le {day}"
        >
          <template #count>
            {{ repeatCount }}
          </template>
          <template #day>
            <FormattedDate
              :date="first.created_at"
              :options="DAY"
            />
          </template>
        </TranslationT>
        <TranslationT
          v-else-if="repeatCount"
          class="whitespace-normal [&_time]:whitespace-nowrap"
          keypath="{count} fois, du {start} au {end}"
        >
          <template #count>
            {{ repeatCount }}
          </template>
          <template #start>
            <FormattedDate
              :date="oldest.created_at"
              :options="rangeDay"
            />
          </template>
          <template #end>
            <FormattedDate
              :date="first.created_at"
              :options="rangeDay"
            />
          </template>
        </TranslationT>
        <TranslationT
          v-else-if="isSession && !sameMinute"
          keypath="{day}, de {start} à {end}"
        >
          <template #day>
            <FormattedDate
              :date="last.created_at"
              format="activity-day"
              :options="DAY"
            />
          </template>
          <template #start>
            <FormattedDate
              :date="last.created_at"
              :options="TIME"
            />
          </template>
          <template #end>
            <FormattedDate
              :date="first.created_at"
              :options="TIME"
            />
          </template>
        </TranslationT>
        <FormattedDate
          v-else
          format="activity"
          :date="first.created_at"
          :options="DAY_AND_TIME"
        />
      </span>
    </div>
    <!-- Indented past the avatar so the detail lines up with the text above it
         rather than with the picture. Gray label, black value, the rows close together:
         a detail reads as one block under its sentence. The label column is as wide as
         the longest label of the entry, so the values stay close to their labels and
         line up within the entry; in a narrow list the value goes under its label. -->
    <dl
      v-if="rows.length"
      v-show="visibleRows.length"
      :id="detailsId"
      class="ml-5 mt-1 mb-0 p-0 space-y-2 text-sm @md:grid @md:grid-cols-[max-content_1fr] @md:gap-x-4 @md:gap-y-1 @md:space-y-0"
    >
      <div
        v-for="(row, index) in visibleRows"
        :key="index"
        class="@md:contents"
      >
        <dt class="m-0 mb-0.5 @md:mb-0 p-0 text-sm/[22px] font-normal text-gray-secondary">
          {{ row.label }}
        </dt>
        <dd class="m-0 min-w-0 p-0 text-sm/[22px] text-gray-title [overflow-wrap:anywhere]">
          <template v-if="row.resource">
            <ActivityResourceName :resource="row.resource" />
            <template v-if="row.changes.length">
              {{ ' ' }}<span class="text-gray-medium">&middot; {{ row.changes.join(', ') }}</span>
            </template>
          </template>
          <template v-else>
            {{ row.changes.join(', ') }}
          </template>
        </dd>
      </div>
    </dl>
    <!-- A long session would push the rest of the history out of sight: only its
         beginning shows until asked for. An automated one, a robot refreshing every file
         of a dataset, keeps its whole detail folded, its sentence saying enough. -->
    <button
      v-if="hiddenCount"
      type="button"
      class="metadata-link ml-5 mt-3 inline-flex items-center gap-1 text-sm/[22px]"
      :aria-expanded="expanded"
      :aria-controls="detailsId"
      @click="expanded = !expanded"
    >
      <template v-if="expanded">
        {{ t('Masquer le détail') }}
      </template>
      <template v-else-if="visibleLimit === 0">
        {{ t('Afficher le détail') }}
      </template>
      <template v-else>
        {{ t('Afficher {n} modifications de plus | Afficher {n} modification de plus | Afficher {n} modifications de plus', hiddenCount) }}
      </template>
      <component
        :is="expanded ? RiArrowUpSLine : RiArrowDownSLine"
        class="size-4 flex-none"
        aria-hidden="true"
      />
    </button>
  </li>
</template>

<script setup lang="ts">
import { RiArrowDownSLine, RiArrowUpSLine } from '@remixicon/vue'
import { computed, ref, useId } from 'vue'
import { useTranslation } from '../../composables/useTranslation'
import { humanJoin } from '../../functions/helpers'
import { ARCHIVE_FIELDS, getActivityChangeLabel, getActivityChangePhrase, getActivityTranslation, isAutomatedActor, isFileReplacement, resourceMetadataChanges, type ActivityGroup } from '../../functions/activities'
import type { Activity } from '../../types/activity'
import ActivityActor from './ActivityActor.vue'
import ActivityResourceName from './ActivityResourceName.vue'
import FormattedDate from '../FormattedDate.vue'
import TranslationT from '../TranslationT.vue'

type ResourceItem = {
  id: string
  title: string | null
  /** The activity that names what happened to the resource in the session. */
  activity: Activity
  /** Deleted by this session. */
  deleted: boolean
  /** Deleted by a later activity of the loaded history, not by this session. */
  deletedLater: boolean
  link: string | null
  /** A new file was uploaded in place of the previous one. */
  fileReplaced: boolean
  /** Every field the session touched, the ones a new file changes left out. */
  fieldChanges: Array<string>
}

type Row = {
  label: string
  resource?: ResourceItem
  changes: Array<string>
}

const props = withDefaults(defineProps<{
  group: ActivityGroup
  calendar?: Intl.DateTimeFormat
  /** Resources the loaded history shows as deleted, whichever activity names them. */
  deletedResources: Set<string>
}>(), {
  calendar: () => new Intl.DateTimeFormat('sv-SE'),
})

const slots = defineSlots<{
  activity?(props: { activity: Activity, resource?: ResourceItem }): unknown
}>()

const { t } = useTranslation()

const VISIBLE_ROWS = 4

const DAY: Intl.DateTimeFormatOptions = { dateStyle: undefined, day: 'numeric', month: 'long' }
const TIME: Intl.DateTimeFormatOptions = { dateStyle: undefined, hour: '2-digit', minute: '2-digit' }
const DAY_AND_TIME: Intl.DateTimeFormatOptions = { ...DAY, ...TIME }

const expanded = ref(false)
const detailsId = useId()

const first = computed(() => props.group.activities[0]!)
const last = computed(() => props.group.activities.at(-1)!)
const isSession = computed(() => props.group.activities.length > 1)
const automated = computed(() => isAutomatedActor(props.group.actor))
const sameMinute = computed(() => first.value.created_at.slice(0, 16) === last.value.created_at.slice(0, 16))
/** How many times the session was run, itself included; 0 when it was not repeated. */
const repeatCount = computed(() => props.group.repeats?.length ? props.group.repeats.length + 1 : 0)
const oldest = computed(() => props.group.repeats?.at(-1)?.at(-1) ?? last.value)
const oldestDay = computed(() => props.calendar.format(Date.parse(oldest.value.created_at)))
const newestDay = computed(() => props.calendar.format(Date.parse(first.value.created_at)))
const rangeDay = computed<Intl.DateTimeFormatOptions>(() => oldestDay.value.slice(0, 4) === newestDay.value.slice(0, 4)
  ? DAY
  : { ...DAY, year: 'numeric' })

const objectEdits = computed(() => props.group.activities.filter(activity => !activity.extras.resource_id))
const objectUpdates = computed(() => objectEdits.value.filter(activity => activity.key.endsWith(':updated') && activity.key !== 'topic:element:updated'))
const objectDeletions = computed(() => objectEdits.value.filter(activity => activity.key.endsWith(':deleted')))

function uniqueChangeLabels(activities: Array<Activity>, fields = (activity: Activity) => activity.changes ?? []) {
  const labels = activities.flatMap(activity => fields(activity)
    .map(change => getActivityChangeLabel(activity, change)))
  return [...new Set(labels)]
}

// The title is only carried by the activities recorded since the backend started
// storing it; the older ones have none, and the name reads "sans titre".
// The newest one wins, a session often being the one that renamed it.
const resources = computed<Array<ResourceItem>>(() => {
  const byId = new Map<string, Array<Activity>>()
  for (const activity of props.group.activities) {
    const id = activity.extras.resource_id
    if (!id) continue
    byId.set(id, [...(byId.get(id) ?? []), activity])
  }
  return [...byId.entries()].map(([id, activities]) => {
    const deletion = activities.find(activity => activity.key === 'dataset:resource:deleted')
    const addition = activities.find(activity => activity.key === 'dataset:resource:added')
    const activity = deletion ?? addition ?? activities[0]!
    const deleted = Boolean(deletion) || props.deletedResources.has(id)
    const fileReplaced = activity.key === 'dataset:resource:updated' && activities.some(isFileReplacement)
    return {
      id,
      title: activities.find(activity => activity.extras.resource_title)?.extras.resource_title ?? null,
      activity,
      deleted: Boolean(deletion),
      deletedLater: !deletion && deleted,
      link: deleted || activity.related_to_kind !== 'Dataset' ? null : `${activity.related_to_url}?resource_id=${id}`,
      fileReplaced,
      fieldChanges: uniqueChangeLabels(activities, resourceMetadataChanges),
    }
  })
})

function onlyArchiving(activities: Array<Activity>) {
  const changes = activities.flatMap(activity => activity.changes ?? [])
  return changes.length > 0 && changes.every(change => ARCHIVE_FIELDS.includes(change))
}

/**
 * The fields an update names in its sentence, with their article, when it can name them
 * all: no more than `max`, each with a way to be said in a sentence.
 */
function fieldPhrases(activities: Array<Activity>, max: number) {
  if (onlyArchiving(activities)) return null
  const phrases = [...new Set(activities.flatMap(activity => (activity.changes ?? [])
    .map(change => getActivityChangePhrase(activity, change))))]
  if (!phrases.length || phrases.length > max || phrases.some(phrase => !phrase)) return null
  return phrases as Array<string>
}

/**
 * The fields of the object the sentence names: two when it is about them alone, one
 * when it also tells about resources, none after a deletion, which "l'a modifié"
 * follows. The detail then has nothing to add about them. A sentence the parent words
 * itself names none: the detail keeps them.
 */
const namedObjectFields = computed(() => {
  if (!objectUpdates.value.length || objectDeletions.value.length) return null
  if (!isSession.value) return resources.value.length ? null : fieldPhrases(objectUpdates.value, 2)
  return fieldPhrases(objectUpdates.value, resources.value.length ? 1 : 2)
})

/**
 * An edit of the object itself only ever changes its metadata. The sentence names the
 * fields when there are few, "a modifié la licence et les mots-clés", as GitHub does
 * ("changed the title"), rather than a label repeating it above a list. Past that it
 * says "les métadonnées" and the detail names them. Archiving gets a sentence of its
 * own: it changes how the object is shown, not what it describes. The activity does not
 * say which way it went, hence "l'archivage" rather than "a archivé". An edit recorded
 * before the fields were, with none to name, keeps the general wording.
 */
function objectSentence(activities: Array<Activity>) {
  const activity = activities[0]!
  if (!objectUpdates.value.length || !activities.some(edit => edit.changes?.length)) return keepShortWordsAttached(getActivityTranslation(activity))
  if (onlyArchiving(activities)) return keepShortWordsAttached(t('a modifié l\'archivage'))
  const fields = namedObjectFields.value
  return keepShortWordsAttached(fields ? t('a modifié {fields}', { fields: humanJoin(fields) }) : t('a modifié les métadonnées'))
}

function resourceSentence(resource: ResourceItem) {
  return keepShortWordsAttached(resource.fileReplaced ? t('a remplacé le fichier de la ressource') : getActivityTranslation(resource.activity))
}

/**
 * A one-letter word ("a", "à") left alone at the end of a line reads as a slip, and a
 * count parted from what it counts ("6 / ressources") too: French typography ties both
 * to the next word.
 */
function keepShortWordsAttached(sentence: string) {
  return sentence.replace(/(^|\s)([aà]) /g, '$1$2\u00A0').replace(/(\d) /g, '$1\u00A0')
}

/** A session about a single resource reads like a single activity about it. */
const headlineResource = computed(() => isSession.value && !objectEdits.value.length && resources.value.length === 1
  ? resources.value[0]!
  : null)

const summary = computed(() => keepShortWordsAttached(summarize()))

const OBJECT_NOUNS: Record<string, string> = {
  Dataset: 'le jeu de données',
  Dataservice: 'le service de données',
  Reuse: 'la réutilisation',
  Organization: 'l\'organisation',
  Topic: 'la thématique',
}

/**
 * Says each thing the session did, in a fixed order: "a supprimé 6 ressources et
 * modifié une ressource" rather than "a modifié 7 ressources".
 */
function summarize() {
  if (!resources.value.length && !objectDeletions.value.length) return objectSentence(objectEdits.value)
  const object = t(OBJECT_NOUNS[first.value.related_to_kind] ?? 'l\'objet')
  const actions: Array<string> = []
  const deletions = objectDeletions.value.length
  if (deletions) {
    actions.push(deletions > 1 ? t('supprimé {object} {n} fois', { object, n: deletions }) : t('supprimé {object}', { object }))
  }
  if (objectUpdates.value.length) {
    const fields = objectUpdates.value.flatMap(activity => activity.changes ?? [])
    if (onlyArchiving(objectUpdates.value)) actions.push(t('modifié l\'archivage'))
    else if (deletions) actions.push(t('l\'a modifié'))
    else if (!fields.length) actions.push(t('mis à jour {object}', { object }))
    else if (namedObjectFields.value) actions.push(t('modifié {fields}', { fields: namedObjectFields.value[0]! }))
    else actions.push(t('modifié les métadonnées'))
  }
  const count = (action: (resource: ResourceItem) => boolean) => resources.value.filter(action).length
  const added = count(resource => resource.activity.key === 'dataset:resource:added')
  const removed = count(resource => resource.activity.key === 'dataset:resource:deleted')
  const replaced = count(resource => resource.fileReplaced)
  const updated = count(resource => resource.activity.key === 'dataset:resource:updated' && !resource.fileReplaced)
  if (added) actions.push(t('ajouté une ressource | ajouté {n} ressources', added))
  if (removed) actions.push(t('supprimé une ressource | supprimé {n} ressources', removed))
  if (replaced) actions.push(t('remplacé le fichier d\'une ressource | remplacé les fichiers de {n} ressources', replaced))
  if (updated) actions.push(t('modifié une ressource | modifié {n} ressources', updated))
  return t('a {actions}', { actions: humanJoin(actions) })
}

const RESOURCE_LABELS: Record<string, string> = {
  'dataset:resource:added': 'Ressource ajoutée',
  'dataset:resource:updated': 'Ressource mise à jour',
  'dataset:resource:deleted': 'Ressource supprimée',
}

const rows = computed<Array<Row>>(() => {
  const { added, removed, token_id, grants } = first.value.extras
  if (added || removed || token_id) {
    const details: Row[] = []
    if (token_id) details.push({ label: t('Identifiant de la clé'), changes: [token_id] })
    for (const [label, items] of [[t('Droits ajoutés'), added], [t('Droits retirés'), removed], [t('Droits de la clé'), grants]] as const) {
      if (items?.length) {
        details.push({ label, changes: items.map(item => `${'role' in item ? item.role : item.permission} · ${item.scope}`) })
      }
    }
    return details
  }
  // Named in the sentence above, the resource only leaves its fields to detail.
  const named = headlineResource.value ?? (isSession.value ? null : resources.value[0])
  if (named || !isSession.value) {
    let changes: Array<string>
    if (!isSession.value && slots.activity) changes = uniqueChangeLabels(props.group.activities)
    else if (named) changes = named.fieldChanges
    else changes = onlyArchiving(props.group.activities) || namedObjectFields.value ? [] : uniqueChangeLabels(props.group.activities)
    return changes.length ? [{ label: t('Métadonnées modifiées'), changes }] : []
  }
  const objectChanges = onlyArchiving(objectUpdates.value) || namedObjectFields.value ? [] : uniqueChangeLabels(objectEdits.value)
  return [
    ...(objectChanges.length ? [{ label: t('Métadonnées modifiées'), changes: objectChanges }] : []),
    ...resources.value.map(resource => ({
      label: resource.fileReplaced ? t('Fichier remplacé') : t(RESOURCE_LABELS[resource.activity.key]!),
      resource,
      changes: resource.fieldChanges,
    })),
  ]
})

const visibleLimit = computed(() => automated.value && isSession.value ? 0 : VISIBLE_ROWS)

// Folding away a single row would save nothing: the button takes its place.
const hiddenCount = computed(() => {
  if (visibleLimit.value === 0) return rows.value.length
  return rows.value.length > visibleLimit.value + 1 ? rows.value.length - visibleLimit.value : 0
})
const visibleRows = computed(() => expanded.value || !hiddenCount.value ? rows.value : rows.value.slice(0, visibleLimit.value))
</script>
