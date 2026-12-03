// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DateRangeDetails from '~/datagouv-components/src/components/DateRangeDetails.vue'

// Local times (no `Z`), so the displayed day does not depend on the time zone of the machine.
function display(start: string, end: string | null) {
  return mount(DateRangeDetails, { props: { range: { start, end } } }).text()
}

describe('DateRangeDetails', () => {
  it('shows a single day as the date alone, capitalized', () => {
    expect(display('2026-08-05T00:00:00', '2026-08-05T00:00:00')).toBe('5 août 2026')
  })

  it('shows an open range from the start of a year', () => {
    expect(display('2019-01-01T00:00:00', null)).toBe('Depuis 2019')
  })

  it('shows a whole month as the month and its year', () => {
    expect(display('2024-03-01T00:00:00', '2024-03-31T00:00:00')).toBe('Mars 2024')
  })

  it('shows a range of days within a year', () => {
    expect(display('2024-03-01T00:00:00', '2024-03-12T00:00:00')).toBe('Du 1 mars au 12 mars 2024')
  })
})
