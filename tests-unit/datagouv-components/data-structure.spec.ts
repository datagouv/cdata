// @vitest-environment happy-dom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref, Suspense } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DataStructure from '~/datagouv-components/src/components/ResourceAccordion/DataStructure.vue'
import type { TabularColumnProfile, TabularProfile, TabularProfileResponse } from '~/datagouv-components/src/components/TabularExplorer/types'
import type { Resource } from '~/datagouv-components/src/types/resources'

const { injectMock } = vi.hoisted(() => ({ injectMock: vi.fn() }))
vi.mock('~/datagouv-components/src/composables/useTabularProfile', () => ({ injectTabularProfile: injectMock }))

const ROWS = 100

enableAutoUnmount(afterEach)

function profileOf(profile: TabularProfile): TabularProfileResponse {
  return { profile, deleted_at: null, dataset_id: 'dataset', indexes: null }
}

function column(name: string, stats: TabularColumnProfile, format = 'string', python_type = 'string'): TabularProfile {
  return {
    header: [name],
    columns: { [name]: { format, python_type } },
    total_lines: ROWS,
    profile: { [name]: stats },
  }
}

async function mountStructure(profile: TabularProfileResponse) {
  injectMock.mockResolvedValue({ data: ref(profile), status: ref('success') })
  // In the document: a row opens its card only when its chevron is visible.
  const wrapper = mount(defineComponent({
    render: () => h(Suspense, null, { default: () => h(DataStructure, { resource: { id: 'resource' } as Resource }) }),
  }), { attachTo: document.body })
  await flushPromises()
  return wrapper
}

async function openCard(wrapper: Awaited<ReturnType<typeof mountStructure>>) {
  await wrapper.get('tbody button[aria-expanded]').trigger('click')
}

describe('DataStructure', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr-FR')
  })

  it('does not claim a column left unchecked by a revalidation has no missing values', async () => {
    // A revalidation skips the columns of no specific format: their counts stay at 0.
    const wrapper = await mountStructure(profileOf(column('commentaire', { tops: [], nb_distinct: 0, nb_missing_values: 0 })))
    const missing = wrapper.get('tbody tr td:nth-of-type(3)')
    expect(missing.text()).not.toContain('%')
    // Not counted rather than not filled, as the distinct values of the same row.
    expect(missing.text()).toContain('Non décomptées')
    expect(wrapper.get('tbody tr td:nth-of-type(4)').text()).toContain('Non décomptées')
  })

  it('gives the missing values of an empty column', async () => {
    const wrapper = await mountStructure(profileOf(column('vide', { tops: [], nb_distinct: 0, nb_missing_values: ROWS })))
    expect(wrapper.get('tbody tr td:nth-of-type(3)').text()).toMatch(/^100\s%$/)
    // The row says it all: no card to open.
    expect(wrapper.find('tbody button[aria-expanded]').exists()).toBe(false)
  })

  it('leaves the statistics out of a profile without any', async () => {
    const wrapper = await mountStructure(profileOf({ ...column('id', { tops: [], nb_distinct: 0, nb_missing_values: 0 }), profile: {} }))
    expect(wrapper.find('thead').text()).not.toContain('Manquantes')
  })

  it('counts as reference data only the columns of a public reference', async () => {
    const stats = { tops: [], nb_distinct: 1, nb_missing_values: 0 }
    const wrapper = await mountStructure(profileOf({
      header: ['annee', 'montant', 'site_web', 'siret', 'association'],
      columns: {
        annee: { format: 'year', python_type: 'int' },
        montant: { format: 'money', python_type: 'float' },
        site_web: { format: 'url', python_type: 'string' },
        siret: { format: 'siret', python_type: 'string' },
        // The Import register of associations, as the RNA and WALDEC ones.
        association: { format: 'code_import', python_type: 'string' },
      },
      total_lines: ROWS,
      profile: { annee: stats, montant: stats, site_web: stats, siret: stats, association: stats },
    }))
    const badges = wrapper.findAll('ul[aria-label="Colonnes par type"] li').map(item => item.text().replace(/\s+/g, ' '))
    expect(badges).toEqual(['Année 1', 'Nombre 1', 'Texte 1', 'Données de référence 2'])
  })

  it('lists the frequent dates as written in the file', async () => {
    const tops = [
      { value: '2024-03-05', count: 40 },
      { value: '05/03/2024', count: 30 },
      { value: '2024-03-05 10:00', count: 20 },
      { value: '2024-03-05 14:00', count: 10 },
    ]
    const wrapper = await mountStructure(profileOf(column('date_seance', { tops, nb_distinct: 4, nb_missing_values: 0 }, 'date', 'date')))
    await openCard(wrapper)
    const values = wrapper.findAll('li span.truncate').map(value => value.text())
    expect(values).toEqual(['2024-03-05', '05/03/2024', '2024-03-05 10:00', '2024-03-05 14:00'])
  })

  it('gives the mean of small numbers instead of rounding it to 0', async () => {
    const stats = { tops: [], nb_distinct: 50, nb_missing_values: 0, min: 0.001, max: 0.009, mean: 0.0034, std: 1234.5678 }
    const wrapper = await mountStructure(profileOf(column('taux', stats, 'float', 'float')))
    await openCard(wrapper)
    const card = wrapper.get('tbody tr[id]').text()
    expect(card).toContain('Moyenne0,0034')
    expect(card).toMatch(/Écart type1\s234,57/)
  })

  it('opens the count of distinct values in a narrow space only, where the row leaves it out', async () => {
    // Many values, none standing out: the card only has the count of distinct values.
    const tops = [{ value: 'a', count: 1 }, { value: 'b', count: 1 }]
    const wrapper = await mountStructure(profileOf(column('libelle', { tops, nb_distinct: 80, nb_missing_values: 0 })))
    const button = wrapper.get('tbody button[aria-expanded]')
    expect(button.classes()).toContain('@xl:hidden')
    await button.trigger('click')
    const card = wrapper.get('tbody tr[id]')
    expect(card.classes()).toContain('@xl:hidden')
    expect(card.text()).toContain('Valeurs distinctes80')
  })

  it('keeps the card closed when the click ends a text selection', async () => {
    const tops = [{ value: 'Paris', count: 60 }, { value: 'Lyon', count: 40 }]
    const wrapper = await mountStructure(profileOf(column('ville', { tops, nb_distinct: 2, nb_missing_values: 0 })))
    const row = wrapper.get('tbody tr')
    vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'ville' } as Selection)
    await row.trigger('click')
    expect(wrapper.find('tbody tr[id]').exists()).toBe(false)
    vi.mocked(window.getSelection).mockReturnValue({ toString: () => '' } as Selection)
    await row.trigger('click')
    expect(wrapper.find('tbody tr[id]').exists()).toBe(true)
  })

  it('reacts to the pointer only on a row that opens', async () => {
    const wrapper = await mountStructure(profileOf(column('commentaire', { tops: [], nb_distinct: 0, nb_missing_values: 0 })))
    const row = wrapper.get('tbody tr')
    expect(row.classes().join(' ')).not.toContain('hover:')
    expect(row.classes()).not.toContain('cursor-pointer')
  })

  it('stands in for the table with a skeleton while the profile loads', async () => {
    injectMock.mockResolvedValue({ data: ref(null), status: ref('pending') })
    const wrapper = mount(defineComponent({
      render: () => h(Suspense, null, { default: () => h(DataStructure, { resource: { id: 'resource' } as Resource }) }),
    }))
    await flushPromises()
    expect(wrapper.get('[role="status"]').attributes('aria-label')).toBe('Chargement de la structure…')
    expect(wrapper.findAll('[role="status"] tbody tr').length).toBeGreaterThan(0)
  })

  it('filters the columns by name, and clears the search with Escape', async () => {
    const names = Array.from({ length: 13 }, (_, index) => `colonne_${index + 1}`)
    const stats = { tops: [], nb_distinct: 1, nb_missing_values: 0 }
    const wrapper = await mountStructure(profileOf({
      header: names,
      columns: Object.fromEntries(names.map(name => [name, { format: 'string', python_type: 'string' }])),
      total_lines: ROWS,
      profile: Object.fromEntries(names.map(name => [name, stats])),
    }))
    const search = wrapper.get('input[type="search"]')
    expect(search.attributes('aria-label')).toBe('Rechercher une colonne')
    await search.setValue('colonne_1')
    expect(wrapper.findAll('tbody th').map(name => name.text())).toEqual(['colonne_1Texte', 'colonne_10Texte', 'colonne_11Texte', 'colonne_12Texte', 'colonne_13Texte'])
    await search.trigger('keydown', { key: 'Escape' })
    expect(wrapper.findAll('tbody th')).toHaveLength(13)
  })

  it('lists a frequent value of 0 as 0, not as an empty value', async () => {
    // The profile keeps the values of a number column as numbers.
    const tops = [{ value: 0, count: 60 }, { value: 1, count: 40 }] as unknown as TabularColumnProfile['tops']
    const wrapper = await mountStructure(profileOf(column('enfants', { tops, nb_distinct: 2, nb_missing_values: 0 }, 'int', 'int')))
    await openCard(wrapper)
    const values = wrapper.findAll('li span.truncate').map(value => value.text())
    expect(values).toEqual(['0', '1'])
  })

  it('formats the frequent values of a number column as numbers', async () => {
    const tops = [{ value: 1234.5, count: 60 }, { value: 2, count: 40 }] as unknown as TabularColumnProfile['tops']
    const wrapper = await mountStructure(profileOf(column('montant', { tops, nb_distinct: 2, nb_missing_values: 0 }, 'float', 'float')))
    await openCard(wrapper)
    const values = wrapper.findAll('li span.truncate').map(value => value.text().replace(/\s/g, ' '))
    expect(values).toEqual(['1 234,5', '2'])
  })

  it('keeps every decimal of the frequent values of a number column', async () => {
    // Two latitudes a few metres apart must not read the same.
    const tops = [{ value: 48.856614, count: 60 }, { value: 48.856871, count: 40 }] as unknown as TabularColumnProfile['tops']
    const stats = { tops, nb_distinct: 2, nb_missing_values: 0, min: 48.856614, max: 48.856871 }
    const wrapper = await mountStructure(profileOf(column('lat', stats, 'latitude_wgs', 'float')))
    await openCard(wrapper)
    expect(wrapper.findAll('li span.truncate').map(value => value.text())).toEqual(['48,856614', '48,856871'])
  })

  it('does not round the bounds of small numbers to 0', async () => {
    const stats = { tops: [], nb_distinct: 50, nb_missing_values: 0, min: 0.0001, max: 0.0008, mean: 0.0004, std: 0.0002 }
    const wrapper = await mountStructure(profileOf(column('taux', stats, 'float', 'float')))
    await openCard(wrapper)
    const card = wrapper.get('tbody tr[id]').text()
    expect(card).toContain('Minimum0,0001')
    expect(card).toContain('Maximum0,0008')
  })

  it('shows examples of a column whose every row has its own value', async () => {
    const tops = Array.from({ length: 10 }, (_, index) => ({ value: `ID${index}`, count: 1 }))
    const wrapper = await mountStructure(profileOf(column('identifiant', { tops, nb_distinct: ROWS - 4, nb_missing_values: 4 })))
    expect(wrapper.get('tbody tr td:nth-of-type(4)').text().replace(/\s+/g, ' ')).toBe('96 (toutes)')
    await openCard(wrapper)
    expect(wrapper.findAll('ul[aria-label="Exemples"] li').map(item => item.text())).toEqual(['ID0', 'ID1', 'ID2', 'ID3', 'ID4'])
    expect(wrapper.text()).not.toContain('Valeurs les plus fréquentes')
  })

  it('flags a column missing over half of its values', async () => {
    const tops = [{ value: 'M', count: 30 }, { value: 'F', count: 10 }]
    const wrapper = await mountStructure(profileOf(column('sexe', { tops, nb_distinct: 2, nb_missing_values: 60 })))
    expect(wrapper.get('tbody tr td:nth-of-type(3) span').classes()).toContain('text-warning-dark')
  })

  it('gives the shares of the frequent values and of the others among the filled rows', async () => {
    const tops = [{ value: 'Paris', count: 40 }, { value: 'Lyon', count: 20 }]
    const wrapper = await mountStructure(profileOf(column('ville', { tops, nb_distinct: 5, nb_missing_values: 20 })))
    await openCard(wrapper)
    const shares = wrapper.findAll('tbody tr[id] li').map(item => item.text().replace(/\s+/g, ' '))
    expect(shares).toEqual(['Paris50 %', 'Lyon25 %', 'Autres (3 valeurs)25 %'])
  })

  it('counts a single other value in the singular', async () => {
    const tops = [{ value: 'Paris', count: 50 }, { value: 'Lyon', count: 30 }]
    const wrapper = await mountStructure(profileOf(column('ville', { tops, nb_distinct: 3, nb_missing_values: 0 })))
    await openCard(wrapper)
    expect(wrapper.text()).toContain('Autres (1 valeur)')
  })
})
