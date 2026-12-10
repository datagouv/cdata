// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { ColumnDefinition, TabularAggregateType } from '@datagouv/components-next'
import { SearchableSelect } from '@datagouv/components-next'
import IndicatorFields from '~/components/Visualizations/IndicatorFields.vue'
import type { IndicatorDraftForm } from '~/utils/visualizationDrafts'

vi.mock('@datagouv/components-next', async importOriginal => ({
  ...await importOriginal<object>(),
  SearchableSelect: { render: () => null },
}))

function indicator(): IndicatorDraftForm {
  return {
    title: 'Logements',
    description: '',
    resource_id: 'r1',
    column: 'nom_region',
    aggregate: 'avg',
    filters: null,
    unit: '',
    unit_position: 'suffix',
  }
}

function mountFields(columns: Array<ColumnDefinition> | null) {
  const form = reactive(indicator())
  const wrapper = mount(IndicatorFields, {
    props: { 'modelValue': form, columns, 'onUpdate:modelValue': () => {} },
    global: { mocks: { $t: (key: string) => key } },
  })
  return { form, wrapper }
}

async function choose(aggregate: TabularAggregateType, columns: Array<ColumnDefinition> | null) {
  const { form, wrapper } = mountFields(columns)
  form.aggregate = aggregate
  await wrapper.vm.$nextTick()
  return { form, wrapper }
}

describe('IndicatorFields', () => {
  it('keeps the column while the columns are unknown', async () => {
    expect((await choose('sum', null)).form.column).toBe('nom_region')
  })

  it('drops a column the new calculation cannot use', async () => {
    expect((await choose('sum', [{ name: 'nom_region', type: 'text' }])).form.column).toBeNull()
  })

  it('disables no calculation while the columns are unknown', () => {
    const { wrapper } = mountFields(null)
    expect(wrapper.get('select').findAll('option').map(option => (option.element as HTMLOptionElement).disabled)).toEqual([false, false, false, false, false])
  })

  it('drops the column of a resource known to have no columns', async () => {
    expect((await choose('sum', [])).form.column).toBeNull()
  })

  it('hides and drops the column of a count, which counts the rows, even while the columns are unknown', async () => {
    const { form, wrapper } = await choose('count', null)
    expect(form.column).toBeNull()
    expect(wrapper.findComponent(SearchableSelect).exists()).toBe(false)
  })

  it('shows the column of an average', () => {
    expect(mountFields(null).wrapper.findComponent(SearchableSelect).exists()).toBe(true)
  })
})
