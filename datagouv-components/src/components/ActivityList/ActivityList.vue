<template>
  <!-- 16 px on the sides of a phone, 24 px beyond, as the other admin tabs. -->
  <div
    ref="root"
    class="bg-white p-4 sm:p-6"
  >
    <!-- Only the first page dims the list while it loads: the next ones come in under
         what is already read, the button saying they are on their way. -->
    <LoadingBlock
      :status="page === 1 ? status : 'success'"
      :data="pages[1] ?? activities"
    >
      <template #loader>
        <!-- The first page arrives in place of a skeleton of the list, shaped like
             it, rather than of a spinner over a blank. -->
        <ActivityListSkeleton class="absolute inset-0 bg-white" />
      </template>
      <template #default>
        <template v-if="loadedActivities.length || hasMore">
          <!-- 32 px between months and 24 px from a month to its list, as around a
             metadata section title. -->
          <div class="space-y-8">
            <section
              v-for="(monthlyGroups, month) in groupedActivities"
              :key="month"
            >
              <!-- The rule carries the eye from the month across to the entries it opens,
                 and spaces the groups apart without boxing each of them in. -->
              <div class="flex items-center gap-x-4 mb-4">
                <!-- Sentence case rather than capitals, which read slower. -->
                <h3 class="m-0 text-sm/5 font-bold text-gray-title first-letter:uppercase">
                  <FormattedDate
                    :date="month"
                    :options="{ dateStyle: undefined, year: 'numeric', month: 'long', day: undefined }"
                  />
                </h3>
                <div class="h-px flex-1 bg-gray-default" />
              </div>
              <!-- Ordered: the entries go from the newest to the oldest, which a screen
                 reader announces along with their number. -->
              <ol
                class="space-y-6 p-0 m-0 list-none"
              >
                <ActivityEntry
                  v-for="group in monthlyGroups"
                  :key="group.activities[0]!.id"
                  :group
                  :calendar
                  :deleted-resources
                >
                  <template
                    v-if="$slots.activity"
                    #activity="slotProps"
                  >
                    <slot
                      name="activity"
                      v-bind="slotProps"
                    />
                  </template>
                </ActivityEntry>
              </ol>
            </section>
          </div>
          <!-- More activity comes in under the list rather than in place of it: a session cut
             by a page boundary joins up again, and a deletion keeps marking the older
             activities on the same resource. -->
          <!-- How much of the history is shown says how much is left, the way the
             button alone does not. Read out when more comes in. -->
          <div
            v-if="hasMore || pages[2]"
            class="mt-10 flex flex-col items-center gap-3"
          >
            <p
              class="m-0 text-xs text-gray-medium"
              aria-live="polite"
            >
              {{ editHistory
                ? t('{n} modification sur {total} | {n} modifications sur {total}', { n: loadedActivities.length, total })
                : t('{n} activité sur {total} | {n} activités sur {total}', { n: loadedActivities.length, total }) }}
            </p>
            <p
              v-if="status === 'error'"
              role="alert"
              class="m-0 text-sm text-new-error"
            >
              {{ t('Impossible de charger la suite des activités. Réessayez.') }}
            </p>
            <BrandedButton
              v-if="hasMore"
              color="secondary"
              size="xs"
              :loading="status === 'pending'"
              @click="loadMore"
            >
              {{ t('Afficher plus d\'activités') }}
            </BrandedButton>
          </div>
        </template>
        <div
          v-else
          class="flex flex-col items-center"
        >
          <img
            :src="listSrc"
            class="h-32"
          >
          <p class="fr-text--bold fr-my-3v">
            {{ t(`Il n'y a pas encore d'activité`) }}
          </p>
        </div>
      </template>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useTranslation } from '../../composables/useTranslation'
import { groupActivities, MODIFICATION_ACTIVITY_KEYS, type ActivityGroup } from '../../functions/activities'
import { useFetch } from '../../functions/api'
import type { PaginatedArray } from '../../types/api'
import type { Activity, ActivityKey } from '../../types/activity'
import ActivityEntry from './ActivityEntry.vue'
import ActivityListSkeleton from './ActivityListSkeleton.vue'
import LoadingBlock from '../LoadingBlock.vue'
import BrandedButton from '../BrandedButton.vue'
import FormattedDate from '../FormattedDate.vue'
import listSrc from '../../../assets/illustrations/list.svg?url'

const props = defineProps<{
  id?: string
  user?: string
  /** Only the activities with one of these keys, `MODIFICATION_ACTIVITY_KEYS` for an edit history. */
  keys?: Array<ActivityKey>
}>()

const { t } = useTranslation()

const page = ref(1)

const { data: activities, status, refresh } = await useFetch<PaginatedArray<Activity>>('/api/1/activity/', {
  query: {
    related_to: props.id ?? undefined,
    user: props.user ?? undefined,
    key: props.keys ?? undefined,
    // A robot can fill a whole page with a single session: larger pages leave room
    // for the sessions around it.
    page_size: 50,
    page,
  },
})

// Each page is kept under its number, so that the list is the pages read so far end to end.
const pages = ref<Record<number, PaginatedArray<Activity>>>({})
watch(activities, (loaded) => {
  if (loaded) pages.value = { ...pages.value, [loaded.page]: loaded }
}, { immediate: true })

// New edits push the end of one page onto the next between requests.
const loadedActivities = computed(() => {
  const unique = new Map<string, Activity>()
  for (const loaded of Object.values(pages.value)) {
    for (const activity of loaded.data) unique.set(activity.id, activity)
  }
  return [...unique.values()]
})
const lastPage = computed(() => Object.values(pages.value).at(-1))
const hasMore = computed(() => Boolean(lastPage.value?.next_page))
// The API counts inaccessible entries before removing them from each page.
const total = computed(() => {
  const last = lastPage.value
  const remaining = last ? Math.max(0, last.total - last.page * last.page_size) : 0
  return loadedActivities.value.length + remaining
})

// The next page is the one after the last read, not after the last asked for: a page
// that failed to load is asked for again rather than skipped.
function loadMore() {
  entriesBefore = entries().length
  const next = lastPage.value!.page + 1
  if (page.value === next) void refresh()
  else page.value = next
}

// Once more activity has come in, the focus moves to the first new entry: a keyboard or
// screen reader user goes on reading from there rather than from the button, which
// the new entries have pushed away or which is gone. A page that only extends the last
// entry, a robot's repeats, brings no new one: the focus goes to that entry.
const root = useTemplateRef<HTMLElement>('root')
let entriesBefore: number | null = null
function entries() {
  return [...root.value?.querySelectorAll<HTMLElement>('[data-activity-entry]') ?? []]
}
watch(loadedActivities, async () => {
  if (entriesBefore === null) return
  const before = entriesBefore
  entriesBefore = null
  await nextTick()
  const found = entries()
  const target = found[before] ?? found.at(-1)
  target?.focus()
})

// Hydrate the same groups as the server before switching to the reader's days.
// Swedish dates give us YYYY-MM-DD keys for both days and months.
const calendar = shallowRef(new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC' }))
onMounted(() => {
  calendar.value = new Intl.DateTimeFormat('sv-SE')
})

// The edits of one session are folded together first, a session never spanning two
// days, and so are the sessions repeating each other. Each entry then goes under the
// month of its newest activity: a robot refreshing a file every day from the 28th to the
// 3rd reads as one entry, not one at the end of each month.
const editHistory = computed(() => props.keys?.length && props.keys.every(key => MODIFICATION_ACTIVITY_KEYS.includes(key)))
const groups = computed(() => editHistory.value
  ? groupActivities(loadedActivities.value, calendar.value)
  : loadedActivities.value.map(activity => ({ actor: activity.actor, activities: [activity] })))
const groupedActivities = computed(() => groups.value
  .reduce((grouped, group) => {
    const month = calendar.value.format(Date.parse(group.activities[0]!.created_at)).slice(0, 7)
    grouped[month] = [...(grouped[month] ?? []), group]
    return grouped
  }, {} as Record<string, Array<ActivityGroup>>))

// A deletion tells about every earlier activity on the same resource, not only its own.
const deletedResources = computed(() => new Set(loadedActivities.value
  .filter(activity => activity.key === 'dataset:resource:deleted' && activity.extras.resource_id)
  .map(activity => activity.extras.resource_id!)))
</script>
