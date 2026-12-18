<template>
  <!-- Measured against "now" and read in the reader's timezone, the text and the title
       legitimately differ between the server render and the browser. -->
  <time
    :datetime="parsed.toISOString()"
    :title="exact === formatted ? undefined : exact"
    data-allow-mismatch="text,attribute"
  >{{ formatted }}</time>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslation } from '../../composables/useTranslation'
import { formatFrenchFirstDay, useFormatDate } from '../../functions/dates'

const props = withDefaults(defineProps<{
  date: string
  /**
   * `time`: "il y a 5 minutes", "il y a 3 heures", then "hier", "il y a 3 jours".
   * `day`: "aujourd'hui", "hier", "il y a 3 jours", for a date followed by its hours.
   * `none`: always the date, for the bounds of a range.
   */
  precision?: 'time' | 'day' | 'none'
  /** How a date older than a week is written. */
  options: Intl.DateTimeFormatOptions
}>(), {
  precision: 'time',
})

const { t, locale } = useTranslation()
const { formatDate } = useFormatDate()

/** Past a week, "il y a 9 jours" makes the reader count: the date says it better. */
const RECENT_DAYS = 7

const parsed = computed(() => new Date(props.date))

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/**
 * GitHub, Notion and Vercel all word a recent edit from now, the moment it happened
 * being one hover away, and an older one by its date.
 */
const formatted = computed(() => {
  const now = new Date()
  const elapsed = now.getTime() - parsed.value.getTime()
  const days = Math.round((startOfDay(now) - startOfDay(parsed.value)) / 86_400_000)
  if (props.precision === 'none' || elapsed < 0 || days >= RECENT_DAYS || !('RelativeTimeFormat' in Intl)) {
    return formatFrenchFirstDay(formatDate(parsed.value, props.options), parsed.value, locale)
  }
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (props.precision === 'time' && days === 0) {
    const minutes = Math.floor(elapsed / 60_000)
    if (minutes < 1) return t('à l\'instant')
    if (minutes < 60) return relative.format(-minutes, 'minute')
    return relative.format(-Math.floor(minutes / 60), 'hour')
  }
  return relative.format(-days, 'day')
})

const exact = computed(() => formatFrenchFirstDay(formatDate(parsed.value, { dateStyle: 'long', timeStyle: 'short' }), parsed.value, locale))
</script>
