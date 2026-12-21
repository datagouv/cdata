import { useTranslation } from '../composables/useTranslation'

const SECONDS_IN_A_DAY = 3600 * 24

/**
 * `2026`, `2026-04` and `2026-04-24` carry no time of day. `new Date()` reads them as
 * midnight UTC, an instant they never claimed, and then converts it: a reader west of
 * UTC gets the day before — and with it the month, and sometimes the year.
 */
export const PLAIN_DATE = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/

/**
 * A date value read as the day it names. A plain date is built in local time, where no
 * conversion can move it; anything else is an instant and keeps being read as one.
 */
export function parseDateValue(value: Date | string | null | undefined): Date | null {
  if (!value) return null
  const plain = typeof value === 'string' ? value.match(PLAIN_DATE) : null
  const date = plain
    ? new Date(Number(plain[1]), Number(plain[2] ?? 1) - 1, Number(plain[3] ?? 1))
    : new Date(value)
  return isNaN(date.getTime()) ? null : date
}

export function useFormatDate() {
  const { t, locale } = useTranslation()

  const formatDate = (date: Date | string | null | undefined, options: Intl.DateTimeFormatOptions = {}) => {
    if (!date) {
      return ''
    }
    // An explicit `dateStyle: undefined` overrides the default, which is how callers ask
    // for `year`/`month` components — `dateStyle` and those cannot be combined.
    const formatted = new Intl.DateTimeFormat(locale, { dateStyle: 'long', ...options }).format(new Date(date))
    // Only a day followed by a month in words takes the French ordinal.
    return locale.startsWith('fr') ? formatted.replace(/(^|\s)1 (?=\p{L})/u, '$11er ') : formatted
  }

  /**
   * Format date as relative from now.
   * It displays "today" or Intl.RelativeTimeFormat content, based on date.
   */
  const formatFromNow = (date: Date | string | null | undefined) => {
    if (!date) {
      return ''
    }
    if (!('RelativeTimeFormat' in Intl)) {
      return t('le {date}', { date: formatDate(date) })
    }
    const today = new Date()
    today.setHours(0)
    today.setMinutes(0)
    today.setSeconds(0)
    const dateWithoutTime = new Date(date)
    dateWithoutTime.setHours(0)
    dateWithoutTime.setMinutes(0)
    dateWithoutTime.setSeconds(0)
    // Get the diff in second between today and the provided date
    const diff = Math.round((dateWithoutTime.getTime() - today.getTime()) / 1000)
    const units: Array<{ unit: Intl.RelativeTimeFormatUnit, seconds: number, changeAfter: number }> = [
      {
        unit: 'day',
        seconds: SECONDS_IN_A_DAY,
        changeAfter: 30,
      },
      {
        unit: 'month',
        seconds: SECONDS_IN_A_DAY * 30,
        changeAfter: 12,
      },
      {
        unit: 'year',
        seconds: SECONDS_IN_A_DAY * 365,
        changeAfter: Infinity,
      },
    ]
    const correctUnit = units.find((unit) => {
      const diffInUnit = Math.abs(diff / unit.seconds)
      return diffInUnit < unit.changeAfter
    })!
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(Math.round(diff / correctUnit?.seconds), correctUnit?.unit)
  }

  /**
   * Format date relative form now if date is less than a month ago.
   * Otherwise, show a formatted date.
   */
  const formatRelativeIfRecentDate = (date: Date | string | null | undefined, options: Intl.DateTimeFormatOptions = {}) => {
    if (!date) {
      return ''
    }
    const today = new Date()
    today.setHours(0)
    today.setMinutes(0)
    today.setSeconds(0)
    const dateWithoutTime = new Date(date)
    dateWithoutTime.setHours(0)
    dateWithoutTime.setMinutes(0)
    dateWithoutTime.setSeconds(0)
    // `getTime()` returns milliseconds, `SECONDS_IN_A_DAY` is in seconds
    const diffInSeconds = Math.abs(dateWithoutTime.getTime() - today.getTime()) / 1000
    if (diffInSeconds >= SECONDS_IN_A_DAY * 30) {
      return t('le {date}', { date: formatDate(date, options) })
    }
    return formatFromNow(date)
  }

  function formatActivityDate(date: Date, precision: 'activity' | 'activity-day', options: Intl.DateTimeFormatOptions) {
    const now = new Date()
    const elapsedMs = now.getTime() - date.getTime()
    // Round midnight differences so a clock change still counts as a single day.
    const midnightMs = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()
    const days = Math.round((midnightMs(now) - midnightMs(date)) / (SECONDS_IN_A_DAY * 1000))
    if (elapsedMs < 0 || days >= 7 || !('RelativeTimeFormat' in Intl)) return formatDate(date, options)
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
    if (precision === 'activity-day' || days > 0) return relative.format(-days, 'day')
    const minutes = Math.floor(elapsedMs / 60_000)
    if (minutes < 1) return t('à l\'instant')
    if (minutes < 60) return relative.format(-minutes, 'minute')
    return relative.format(-Math.floor(minutes / 60), 'hour')
  }

  return {
    formatActivityDate,
    formatDate,
    formatFromNow,
    formatRelativeIfRecentDate,
  }
}
