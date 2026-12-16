<template>
  <span>{{ display }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslation } from '../composables/useTranslation'

const props = defineProps<{
  range: { start: string, end: string | null }
}>()

const { t } = useTranslation()

// The range is made of days (`2019-01-01`), which `new Date()` reads as midnight UTC: in a negative
// time zone, that is still the day before. With a time and no offset, it is read as a local date.
function parseDay(value: string): Date {
  return new Date(`${value.slice(0, 10)}T00:00`)
}

const start = computed(() => parseDay(props.range.start))
const end = computed(() => props.range.end ? parseDay(props.range.end) : null)

// A metadata value starts with a capital letter: "Depuis 2019", "Mars 2024".
const display = computed(() => {
  const text = String(rawDisplay.value)
  return text.charAt(0).toLocaleUpperCase('fr-FR') + text.slice(1)
})

const rawDisplay = computed(() => {
  let startDisplay: string | number | null = null
  let endDisplay: string | number | null = null
  let isDiscrete = false
  let hasPronoun = false

  const showDayMonthYear = new Intl.DateTimeFormat('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }).format
  const showDayMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', day: 'numeric' }).format
  const showMonthYear = new Intl.DateTimeFormat('fr-FR', { year: 'numeric', month: 'long' }).format
  const showMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format

  if (start.value.getDate() === 1 && start.value.getMonth() === 0 && (!end.value || (end.value.getDate() === 31 && end.value.getMonth() === 11))) {
    startDisplay = start.value.getFullYear()
    if (end.value && end.value.getFullYear() > start.value.getFullYear()) {
      endDisplay = end.value.getFullYear()
      isDiscrete = end.value.getFullYear() === start.value.getFullYear() + 1
    }
  }
  else if (start.value.getDate() === 1 && (!end.value || (end.value.getDate() === lastDayOfMonth(end.value)))) {
    startDisplay = start.value.getFullYear() === end.value?.getFullYear() ? showMonth(start.value) : showMonthYear(start.value)
    if (end.value && (end.value.getFullYear() > start.value.getFullYear() || end.value.getMonth() > start.value.getMonth())) {
      endDisplay = showMonthYear(end.value)
      const monthsApart = (end.value.getFullYear() - start.value.getFullYear()) * 12 + end.value.getMonth() - start.value.getMonth()
      isDiscrete = monthsApart === 1
    }
    else if (end.value) {
      // We are the same month, we will not show the endDisplay so we need to add back the year to the startDisplay
      startDisplay = showMonthYear(start.value)
    }
  }
  else {
    hasPronoun = true
    startDisplay = start.value.getFullYear() === end.value?.getFullYear() ? showDayMonth(start.value) : showDayMonthYear(start.value)
    if (end.value && (end.value.getFullYear() > start.value.getFullYear() || end.value.getMonth() > start.value.getMonth() || end.value.getDate() > start.value.getDate())) {
      endDisplay = showDayMonthYear(end.value)
    }
    else if (end.value) {
      // We are the same day, we will not show the endDisplay so we need to add back the year to the startDisplay
      startDisplay = showDayMonthYear(start.value)
    }
  }

  // Function overloads to express that non-null input -> non-null output
  function addPronoun(value: null): null
  function addPronoun(value: string | number): string | number
  function addPronoun(value: string | number | null): string | number | null
  function addPronoun(value: string | number | null): string | number | null {
    if (!value) return null
    if (!hasPronoun) return value
    return t('le ') + value
  }

  if (endDisplay) {
    if (isDiscrete) {
      return t('{start} et {end}', { start: addPronoun(startDisplay), end: addPronoun(endDisplay) })
    }
    else if (hasPronoun) {
      return t('du {start} au {end}', { start: startDisplay, end: endDisplay })
    }
    else {
      return t('{start} à {end}', { start: startDisplay, end: endDisplay })
    }
  }
  if (!end.value) {
    return t('depuis {start}', { start: addPronoun(startDisplay) })
  }
  // A single day: the date alone, "le 5 août 2026" would read like a sentence fragment.
  return startDisplay
})

function lastDayOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}
</script>
