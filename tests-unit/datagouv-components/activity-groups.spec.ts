import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'vue/server-renderer'
import { createSSRApp, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ActivityEntry from '~/datagouv-components/src/components/ActivityList/ActivityEntry.vue'
import { configKey } from '~/datagouv-components/src/config'
import { groupActivities, type ActivityGroup } from '~/datagouv-components/src/functions/activities'
import type { Activity, ActivityActor, ActivityKey } from '~/datagouv-components/src/types/activity'
import type { UserReference } from '~/datagouv-components/src/types/users'

function user(id: string): UserReference {
  return { class: 'User', id, first_name: 'Jeanne', last_name: id, slug: id, uri: '', page: '', avatar: '', avatar_thumbnail: '' }
}

const jeanne = user('jeanne')
const paul = user('paul')
const robot: ActivityActor = { class: 'ApiToken', id: 'token', owner: jeanne, name: 'Robot' }

function activity(actor: ActivityActor, createdAt: string, key: ActivityKey, more: Partial<Activity> = {}): Activity {
  return {
    id: `${actor.id}-${createdAt}-${key}`,
    actor,
    organization: null,
    related_to: 'Jeu de données',
    related_to_id: 'dataset',
    related_to_kind: 'Dataset',
    related_to_url: '/datasets/dataset/',
    created_at: createdAt,
    label: '',
    key,
    icon: '',
    extras: {},
    changes: [],
    ...more,
  }
}

function resource(id: string, changes: Array<string> = []): Partial<Activity> {
  return { extras: { resource_id: id, resource_title: id }, changes }
}

describe('groupActivities', () => {
  it('keeps metadata changes visible among file replacements', () => {
    const groups = groupActivities([
      activity(robot, '2026-12-18T09:00:00', 'dataset:resource:updated', resource('a', ['url', 'checksum'])),
      activity(robot, '2026-12-17T09:00:00', 'dataset:resource:updated', resource('a', ['url', 'checksum', 'description'])),
    ])
    expect(groups).toHaveLength(2)
  })

  it('folds the edits one actor makes in a row', () => {
    const groups = groupActivities([
      activity(jeanne, '2026-12-14T15:52:00', 'dataset:updated', { changes: ['description'] }),
      activity(jeanne, '2026-12-14T15:20:00', 'dataset:resource:added', resource('a')),
      activity(paul, '2026-12-14T15:10:00', 'dataset:updated', { changes: ['tags'] }),
    ])
    expect(groups.map(group => group.activities.length)).toEqual([2, 1])
  })

  it('starts another session after a long pause the same day', () => {
    const groups = groupActivities([
      activity(jeanne, '2026-12-14T18:00:00', 'dataset:updated', { changes: ['description'] }),
      activity(jeanne, '2026-12-14T08:00:00', 'dataset:updated', { changes: ['tags'] }),
    ])
    expect(groups).toHaveLength(2)
  })

  it('groups UTC timestamps by the day shown to the reader', () => {
    const groups = groupActivities([
      activity(jeanne, '2026-11-15T00:10:00Z', 'dataset:updated', { changes: ['title'] }),
      activity(jeanne, '2026-11-14T23:50:00Z', 'dataset:updated', { changes: ['tags'] }),
    ], new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }))
    expect(groups).toHaveLength(1)
  })

  it('never folds two days together', () => {
    const groups = groupActivities([
      activity(jeanne, '2026-12-15T00:10:00', 'dataset:updated', { changes: ['description'] }),
      activity(jeanne, '2026-12-14T23:50:00', 'dataset:updated', { changes: ['tags'] }),
    ])
    expect(groups).toHaveLength(2)
  })

  it('folds a deletion with the edits around it, but not a creation', () => {
    const groups = groupActivities([
      activity(jeanne, '2023-01-31T12:31:00', 'dataset:updated'),
      activity(jeanne, '2023-01-31T12:30:00', 'dataset:deleted'),
      activity(jeanne, '2023-01-31T12:30:00', 'dataset:updated'),
      activity(jeanne, '2023-01-31T12:29:00', 'dataset:created'),
    ])
    expect(groups.map(group => group.activities.length)).toEqual([3, 1])
  })

  it('folds the sessions that repeat each other into the newest one', () => {
    const days = ['18', '17', '16']
    const groups = groupActivities([
      ...days.flatMap(day => [
        activity(robot, `2026-12-${day}T06:01:30`, 'dataset:resource:updated', resource('a', ['title'])),
        activity(robot, `2026-12-${day}T06:01:00`, 'dataset:resource:updated', resource('a', ['url', 'checksum', day === '17' ? 'title' : 'filesize'])),
      ]),
      activity(robot, '2026-12-15T06:01:00', 'dataset:resource:updated', resource('b', ['description'])),
    ])
    expect(groups).toHaveLength(2)
    expect(groups[0]!.repeats).toHaveLength(2)
    expect(groups[1]!.repeats).toBeUndefined()
  })

  it('keeps a repeated session whole across the end of a month', () => {
    const groups = groupActivities(['12-02', '12-01', '11-30'].map(day =>
      activity(robot, `2026-${day}T06:01:00`, 'dataset:resource:updated', resource('a', ['url', 'checksum']))))
    expect(groups).toHaveLength(1)
    expect(groups[0]!.repeats).toHaveLength(2)
  })
})

async function render(group: ActivityGroup, deletedResources = new Set<string>()) {
  const app = createSSRApp({ render: () => h(ActivityEntry, { group, deletedResources }) })
  app.provide(configKey, { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' })
  app.use(createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { render: () => null } }] }))
  return renderToString(app)
}

async function summary(group: ActivityGroup, deletedResources = new Set<string>()) {
  const html = await render(group, deletedResources)
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '\'').replace(/\s+/g, ' ').replace(/\u00A0/g, ' ')
}

describe('the sentence of a session', () => {
  it('shows both years when repeats span several years', async () => {
    const groups = groupActivities(['2026', '2025'].map(year =>
      activity(robot, `${year}-11-18T09:00:00`, 'dataset:updated')))
    expect(await summary(groups[0]!)).toContain('du 18 novembre 2025 au 18 novembre 2026')
  })

  it('keeps a separate URL edit visible alongside a replacement', async () => {
    const groups = groupActivities([
      activity(jeanne, '2026-12-18T10:10:00', 'dataset:resource:updated', resource('a', ['url'])),
      activity(jeanne, '2026-12-18T10:00:00', 'dataset:resource:updated', resource('a', ['filesize', 'url'])),
      activity(jeanne, '2026-12-17T10:00:00', 'dataset:resource:updated', resource('a', ['filesize', 'url'])),
    ])
    expect(groups).toHaveLength(2)
    expect(await summary(groups[0]!)).toContain('URL')
    expect(await summary(groups[1]!)).not.toContain('URL')
  })

  it('shows edits made after adding a resource alongside another one', async () => {
    const [group] = groupActivities([
      activity(jeanne, '2026-12-18T10:10:00', 'dataset:resource:updated', resource('a', ['description'])),
      activity(jeanne, '2026-12-18T10:01:00', 'dataset:resource:added', resource('a')),
      activity(jeanne, '2026-12-18T10:00:00', 'dataset:resource:added', resource('b')),
    ])
    expect(await summary(group!)).toContain('Description')
  })

  it('names each thing that was done', async () => {
    const text = await summary({
      actor: jeanne,
      activities: [
        activity(jeanne, '2026-12-07T10:54:00', 'dataset:resource:updated', resource('a', ['title'])),
        activity(jeanne, '2026-12-07T10:54:00', 'dataset:resource:deleted', resource('b')),
        activity(jeanne, '2026-12-07T10:54:00', 'dataset:resource:deleted', resource('c')),
      ],
    })
    expect(text).toContain('a supprimé 2 ressources et modifié une ressource')
  })

  it('names the field changed alongside the resources added', async () => {
    const text = await summary({
      actor: jeanne,
      activities: [
        activity(jeanne, '2026-12-18T09:16:00', 'dataset:updated', { changes: ['private'] }),
        activity(jeanne, '2026-12-18T09:12:00', 'dataset:resource:added', resource('a')),
        activity(jeanne, '2026-12-18T09:11:00', 'dataset:resource:added', resource('b')),
      ],
    })
    expect(text).toContain('a modifié la visibilité et ajouté 2 ressources')
    expect(text).not.toContain('Métadonnées modifiées')
  })

  it('says the metadata changed when there are more fields than a sentence holds', async () => {
    const text = await summary({
      actor: jeanne,
      activities: [
        activity(jeanne, '2026-12-18T09:16:00', 'dataset:updated', { changes: ['private', 'tags'] }),
        activity(jeanne, '2026-12-18T09:12:00', 'dataset:resource:added', resource('a')),
      ],
    })
    expect(text).toContain('a modifié les métadonnées et ajouté une ressource')
    expect(text).toContain('Métadonnées modifiées')
  })

  it('names up to two fields of a single edit, with their article', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2026-06-18T09:16:00', 'dataset:updated', { changes: ['license', 'tags'] })] })
    expect(text).toContain('a modifié la licence et les mots-clés')
    expect(text).not.toContain('Métadonnées modifiées')
  })

  it('shows the detail of edits made through an OAuth application', async () => {
    const actor: ActivityActor = {
      class: 'OAuth2Token', id: 'token', owner: jeanne,
      client: { class: 'OAuth2Client', id: 'client', name: 'Transport' },
    }
    const text = await summary({
      actor,
      activities: [
        activity(actor, '2026-06-18T09:16:00', 'dataset:resource:added', resource('A')),
        activity(actor, '2026-06-18T09:12:00', 'dataset:resource:added', resource('B')),
      ],
    })
    expect(text).toContain('via Transport')
    expect(text).not.toContain('Afficher le détail')
    expect(text).toContain('Ressource ajoutée')
  })

  it('distinguishes geographic zones from granularity', async () => {
    const edit = activity(jeanne, '2026-12-18T10:00:00', 'dataset:updated', { changes: ['spatial.zones', 'spatial.granularity'] })
    const text = await summary({ actor: jeanne, activities: [edit] })
    expect(text).toContain('Couverture géographique (zones)')
    expect(text).toContain('Granularité géographique')
  })

  it('lists the fields a sentence has no words for', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2026-06-18T09:16:00', 'dataset:updated', { changes: ['frequency_date'] })] })
    expect(text).toContain('a modifié les métadonnées')
    expect(text).toContain('Date de prochaine mise à jour')
  })

  it('names an untitled resource without its identifier', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2019-04-06T20:02:00', 'dataset:resource:added', { extras: { resource_id: '1f0c' } })] })
    expect(text).toContain('a ajouté la ressource sans titre')
    expect(text).not.toMatch(/>1f0c</)
  })

  it('writes the first day of a month "1er"', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2025-12-01T10:00:00', 'dataset:created')] })
    expect(text).toContain('1er décembre')
  })

  it('words a recent edit from now', async ({ onTestFinished }) => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
    })
    vi.setSystemTime(new Date(2026, 11, 18, 12))
    const createdAt = new Date(Date.now() - 3 * 60 * 60 * 1000 - 60_000).toISOString()
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, createdAt, 'dataset:created')] })
    expect(text).toContain('il y a 3 heures')
  })

  it('keeps the general wording for an edit recorded without its fields', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2019-04-06T20:02:00', 'dataset:updated')] })
    expect(text).toContain('a mis à jour le jeu de données')
    expect(text).not.toContain('Métadonnées modifiées')
  })

  it.each([
    ['checksum', 'Somme de contrôle'],
    ['filesize', 'Taille du fichier'],
  ])('reports a %s edit without claiming the file was replaced', async (field, label) => {
    const edit = activity(jeanne, '2026-12-18T10:00:00', 'dataset:resource:updated', resource('a', [field]))
    const text = await summary({ actor: jeanne, activities: [edit] })
    expect(text).toContain(label)
    expect(text).not.toContain('remplacé')
  })

  it('tells archiving apart from other edits', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2026-12-18T04:55:00', 'dataset:updated', { changes: ['archived'] })] })
    expect(text).toContain('a modifié l\'archivage')
    expect(text).not.toContain('Métadonnées modifiées')
  })

  it('names an archive change even when the object was also deleted', async () => {
    const [group] = groupActivities([
      activity(jeanne, '2026-12-18T11:00:00', 'dataset:deleted'),
      activity(jeanne, '2026-12-18T10:00:00', 'dataset:updated', { changes: ['archived'] }),
    ])
    expect(await summary(group!)).toContain('supprimé le jeu de données et modifié l\'archivage')
  })

  it('says how often a deleted object was deleted again', async () => {
    const text = await summary({
      actor: jeanne,
      activities: [
        activity(jeanne, '2023-01-31T12:31:00', 'dataset:updated'),
        activity(jeanne, '2023-01-31T12:30:00', 'dataset:deleted'),
        activity(jeanne, '2023-01-31T12:29:00', 'dataset:deleted'),
      ],
    })
    expect(text).toContain('a supprimé le jeu de données 2 fois et l\'a modifié')
  })

  it('does not repeat that a resource was deleted', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2026-11-20T17:46:00', 'dataset:resource:deleted', resource('a'))] }, new Set(['a']))
    expect(text).toContain('a supprimé la ressource a')
    expect(text).not.toContain('supprimée depuis')
  })

  it('marks a resource deleted by a later activity', async () => {
    const text = await summary({ actor: jeanne, activities: [activity(jeanne, '2026-11-02T10:41:00', 'dataset:resource:updated', resource('a', ['description']))] }, new Set(['a']))
    expect(text).toContain('(supprimée depuis)')
  })

  it('parts the name from the sentence with a real space', async () => {
    const html = await render({ actor: jeanne, activities: [activity(jeanne, '2026-12-18T09:11:00', 'dataset:created')] })
    expect(html).toMatch(/<\/span> (?:<!--[^>]*-->)*a[\s\u00A0]créé/)
  })
})
