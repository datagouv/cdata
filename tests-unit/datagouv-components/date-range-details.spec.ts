// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import DateRangeDetails from '~/datagouv-components/src/components/DateRangeDetails.vue'

// Dates as udata sends them (`temporal_coverage`: a date without time).
function display(start: string, end: string | null) {
  return mount(DateRangeDetails, { props: { range: { start, end } } }).text()
}

// A day must not move with the time zone of the visitor: in Guadeloupe (UTC−4), midnight UTC is
// still the day before.
describe.each(['Europe/Paris', 'America/Guadeloupe'])('DateRangeDetails in %s', (timeZone) => {
  let previousTimeZone: string | undefined

  beforeEach(() => {
    previousTimeZone = process.env.TZ
    process.env.TZ = timeZone
    // A worker thread ignores a TZ set at run time: the tests would then all run in the system
    // zone, and pass without checking anything.
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(timeZone)
  })

  afterEach(() => {
    process.env.TZ = previousTimeZone
  })

  it('shows a single day as the date alone', () => {
    expect(display('2026-08-05', '2026-08-05')).toBe('5 août 2026')
  })

  it('shows a whole year as the year alone', () => {
    expect(display('2019-01-01', '2019-12-31')).toBe('2019')
  })

  it('shows an open range from the start of a year', () => {
    expect(display('2019-01-01', null)).toBe('Depuis 2019')
  })

  it('shows a whole month as the month and its year', () => {
    expect(display('2024-03-01', '2024-03-31')).toBe('Mars 2024')
  })

  it('joins two consecutive months with "et"', () => {
    expect(display('2024-03-01', '2024-04-30')).toBe('Mars et avril 2024')
    expect(display('2024-12-01', '2025-01-31')).toBe('Décembre 2024 et janvier 2025')
  })

  // The same months a year apart are not consecutive: the range covers them and all in between.
  it('shows months over several years as a range', () => {
    expect(display('2024-03-01', '2025-04-30')).toBe('Mars 2024 à avril 2025')
    expect(display('2024-12-01', '2026-01-31')).toBe('Décembre 2024 à janvier 2026')
  })

  it('shows a range of days within a year', () => {
    expect(display('2024-03-01', '2024-03-12')).toBe('Du 1 mars au 12 mars 2024')
  })

  // A mistyped year (`0024` for `2024`) exists in production: it must stay visible as such.
  it('keeps a year under 100 as it is', () => {
    expect(display('0024-01-01', '2024-12-31')).toBe('24 à 2024')
  })
})
