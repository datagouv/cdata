// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { expect, it } from 'vitest'
import ToolbarSearch from '~/datagouv-components/src/components/TabularExplorer/ToolbarSearch.vue'

function mountSearch(initial: string) {
  const value = ref(initial)
  const wrapper = mount(defineComponent({
    render: () => h(ToolbarSearch, {
      'label': 'Rechercher une valeur',
      'modelValue': value.value,
      'onUpdate:modelValue': (next: string) => { value.value = next },
    }),
  }))
  return { wrapper, value }
}

it('clears the search with its cross, shown once something is typed', async () => {
  const { wrapper, value } = mountSearch('')
  expect(wrapper.find('button').exists()).toBe(false)

  await wrapper.get('input').setValue('paris')
  await wrapper.get('button[aria-label="Effacer la recherche"]').trigger('click')
  expect(value.value).toBe('')
  expect(wrapper.find('button').exists()).toBe(false)
  wrapper.unmount()
})

it('clears the search with Escape', async () => {
  const { wrapper, value } = mountSearch('paris')
  await wrapper.get('input').trigger('keydown', { key: 'Escape' })
  expect(value.value).toBe('')
  wrapper.unmount()
})
