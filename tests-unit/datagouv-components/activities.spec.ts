import { describe, expect, it } from 'vitest'
import { activityRelatedUrl, getActivityTranslation } from '~/datagouv-components/src/functions/activities'
import type { Activity } from '~/datagouv-components/src/types/activity'

function activity(overrides: Partial<Activity>): Activity {
  return {
    related_to: 'Habitants de Bretagne',
    related_to_id: 'v1',
    related_to_kind: 'Indicator',
    related_to_url: 'http://www.test/visualizations/v1/',
    created_at: '2026-11-27T00:00:00Z',
    label: 'raw label',
    key: 'visualization:created',
    icon: '',
    extras: {},
    ...overrides,
  } as Activity
}

describe('getActivityTranslation', () => {
  it('words the creation and the update of a visualization', () => {
    expect(getActivityTranslation(activity({ key: 'visualization:created' }))).toBe('a créé la visualisation')
    expect(getActivityTranslation(activity({ key: 'visualization:updated', related_to_kind: 'Chart' }))).toBe('a mis à jour la visualisation')
  })
})

describe('activityRelatedUrl', () => {
  it('gives no link to a visualization, which has no public page yet', () => {
    expect(activityRelatedUrl(activity({ key: 'visualization:created' }))).toBeNull()
    expect(activityRelatedUrl(activity({ key: 'visualization:updated', related_to_kind: 'Chart' }))).toBeNull()
  })

  it('links any other object to its page', () => {
    expect(activityRelatedUrl(activity({ key: 'reuse:created', related_to_kind: 'Reuse', related_to_url: 'http://www.test/reuses/r1/' }))).toBe('http://www.test/reuses/r1/')
  })
})
