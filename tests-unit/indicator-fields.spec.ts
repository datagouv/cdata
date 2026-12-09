// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { ColumnDefinition, IndicatorForm } from '@datagouv/components-next'
import IndicatorFields from '~/components/Visualizations/IndicatorFields.vue'

vi.mock('@datagouv/components-next', async importOriginal => ({
  ...await importOriginal<object>(),
  SearchableSelect: { render: () => null },
}))

function indicator(): IndicatorForm {
  return {
    owned: { organization: null, owner: 'u' },
    title: 'Logements',
    description: '',
    private: false,
    resource_id: 'r1',
    column: 'nom_region',
    aggregate: 'count',
    filters: null,
    unit: '',
    unit_position: 'suffix',
    extras: {},
  }
}

async function chooseSum(columns: Array<ColumnDefinition> | null) {
  const form = reactive(indicator())
  const wrapper = mount(IndicatorFields, {
    props: { 'modelValue': form, columns, 'onUpdate:modelValue': () => {} },
    global: { mocks: { $t: (key: string) => key } },
  })
  form.aggregate = 'sum'
  await wrapper.vm.$nextTick()
  return form
}

describe('IndicatorFields', () => {
  it('keeps the column while the columns are unknown', async () => {
    expect((await chooseSum(null)).column).toBe('nom_region')
  })

  it('drops a column the new calculation cannot use', async () => {
    expect((await chooseSum([{ name: 'nom_region', type: 'text' }])).column).toBeNull()
  })

  it('disables no calculation while the columns are unknown', () => {
    const wrapper = mount(IndicatorFields, {
      props: { 'modelValue': reactive(indicator()), 'columns': null, 'onUpdate:modelValue': () => {} },
      global: { mocks: { $t: (key: string) => key } },
    })
    expect(wrapper.get('select').findAll('option').map(option => (option.element as HTMLOptionElement).disabled)).toEqual([false, false, false, false, false])
  })

  it('drops the column of a resource known to have no columns', async () => {
    expect((await chooseSum([])).column).toBeNull()
  })
})
