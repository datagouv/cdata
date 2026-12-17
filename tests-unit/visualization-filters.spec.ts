// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { FILTER_CONDITIONS } from '@datagouv/components-next'
import type { AndFilters, ColumnDefinition, Filter, GenericFilter, OrFilters } from '@datagouv/components-next'
import VisualizationFilters from '~/components/Visualizations/VisualizationFilters.vue'

const rule = (column: string): Filter => ({ _cls: 'Filter', column, condition: 'exact', value: '1' })

function mountFilters(modelValue: GenericFilter | null, columns: Array<ColumnDefinition> = []) {
  return mount(VisualizationFilters, {
    props: { modelValue, columns },
    attachTo: document.body,
    global: { mocks: { $t: (key: string) => key } },
  })
}

function buttonByText(wrapper: ReturnType<typeof mountFilters>, text: string) {
  const button = wrapper.findAll('button').find(b => b.text() === text)
  if (!button) throw new Error(`No button « ${text} »`)
  return button
}

describe('VisualizationFilters', () => {
  it('adds a first rule as a bare filter', async () => {
    const wrapper = mountFilters(null)

    await buttonByText(wrapper, 'Ajouter une règle').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([
      [{ _cls: 'Filter', column: '', condition: 'exact', value: '' }],
    ])
  })

  it('adds a group under an or root', async () => {
    const twoRules: AndFilters = { _cls: 'AndFilters', filters: [rule('a'), rule('b')] }
    const wrapper = mountFilters(twoRules)

    await buttonByText(wrapper, 'Ajouter un groupe').trigger('click')

    const [[emitted]] = wrapper.emitted('update:modelValue') as Array<[OrFilters]>
    expect(emitted._cls).toBe('OrFilters')
    expect(emitted.filters).toHaveLength(2)
  })

  it('offers the resource columns', async () => {
    const wrapper = mountFilters(rule(''), [{ name: 'region', type: 'categorical' }])

    // The first Listbox of a rule row is its column picker (the combinator one only renders from the second row).
    await wrapper.find('button[id^="headlessui-listbox-button"]').trigger('click')

    const options = wrapper.findAll('[role="option"]').map(o => o.text())
    expect(options.some(text => text.includes('region'))).toBe(true)
  })

  it('offers as many conditions as FILTER_CONDITIONS lists', async () => {
    const wrapper = mountFilters(rule(''), [{ name: 'region', type: 'categorical' }])
    await wrapper.findAll('button[id^="headlessui-listbox-button"]')[1]!.trigger('click')

    expect(wrapper.findAll('[role="option"]')).toHaveLength(FILTER_CONDITIONS.length)
  })
})
