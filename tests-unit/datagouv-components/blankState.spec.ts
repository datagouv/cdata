// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { RiBarChartBoxLine } from '@remixicon/vue'
import { describe, expect, it } from 'vitest'
import BlankState from '~/datagouv-components/src/components/BlankState.vue'

function mountBlankState(options: { slots?: Record<string, string>, attrs?: Record<string, string> } = {}) {
  return mount(BlankState, {
    props: { icon: RiBarChartBoxLine, title: 'Aucun graphique créé', description: 'Configurez votre première visualisation.' },
    attrs: options.attrs,
    slots: options.slots,
  })
}

describe('BlankState', () => {
  it('renders the title and the description', () => {
    const wrapper = mountBlankState()
    expect(wrapper.get('p.font-medium').text()).toBe('Aucun graphique créé')
    expect(wrapper.get('p.text-sm').text()).toBe('Configurez votre première visualisation.')
  })

  it('hides the icon from assistive technologies', () => {
    const icon = mountBlankState().get('svg')
    expect(icon.attributes('aria-hidden')).toBe('true')
  })

  it('renders the actions slot', () => {
    const wrapper = mountBlankState({ slots: { actions: '<a href="/retour">Retour</a>' } })
    expect(wrapper.get('a[href="/retour"]').text()).toBe('Retour')
  })

  it('renders nothing for the actions when the slot is empty', () => {
    expect(mountBlankState().find('a, button').exists()).toBe(false)
  })

  it('passes its attributes to the root element', () => {
    const wrapper = mountBlankState({ attrs: { 'data-testid': 'blank', 'id': 'blank-id' } })
    expect(wrapper.element.getAttribute('data-testid')).toBe('blank')
    expect(wrapper.element.id).toBe('blank-id')
  })
})
