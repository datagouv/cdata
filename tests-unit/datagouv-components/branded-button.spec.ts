// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BrandedButton from '~/datagouv-components/src/components/BrandedButton.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(props: Record<string, unknown>, attrs: Record<string, string>, label?: string) {
  return mount(BrandedButton, {
    props,
    attrs,
    slots: label ? { default: label } : {},
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('the accessible name of a BrandedButton', () => {
  it('adds the new tab mention to an explicit aria-label, which replaces the rendered one', () => {
    const wrapper = render({ href: 'https://guides.data.gouv.fr', newTab: true }, { 'aria-label': 'Doc' }, 'Consulter')
    expect(wrapper.attributes('aria-label')).toBe('Doc (nouvel onglet)')
  })

  it('falls back on the title when there is no label at all', () => {
    const wrapper = render({ iconOnly: true }, { title: 'Supprimer la bannière' })
    expect(wrapper.attributes('aria-label')).toBe('Supprimer la bannière')
  })

  it('keeps the label, rendered for screen readers only, over the title of an icon-only button', () => {
    const wrapper = render({ iconOnly: true }, { title: 'Supprimer' }, 'Supprimer la ressource')
    expect(wrapper.attributes('aria-label')).toBeUndefined()
    expect(wrapper.get('.sr-only').text()).toBe('Supprimer la ressource')
  })
})
