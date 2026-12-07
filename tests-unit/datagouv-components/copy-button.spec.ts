// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CopyButton from '~/datagouv-components/src/components/CopyButton.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(props: Record<string, unknown>, attrs: Record<string, string> = {}, value?: string) {
  return mount(CopyButton, {
    props: { text: '5c4ae55a634f4117716d5656', label: 'Copier l\'identifiant', copiedLabel: 'Identifiant copié !', ...props },
    attrs,
    slots: value ? { default: value } : {},
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('the accessible name of a CopyButton', () => {
  it('keeps the value of the inline variant, followed by the label', () => {
    const button = render({}, {}, '5c4ae55a634f4117716d5656').get('button')
    expect(button.attributes('aria-label')).toBeUndefined()
    expect(button.text()).toBe('5c4ae55a634f4117716d5656Copier l\'identifiant')
  })

  it('is the label of the icon variant, which has no text', () => {
    const button = render({ variant: 'icon', tooltip: false }).get('button')
    expect(button.attributes('aria-label')).toBe('Copier l\'identifiant')
  })
})

describe('the attributes given to a CopyButton', () => {
  it('lay out the whole component with the classes, and describe the button with the rest', () => {
    const wrapper = render({ variant: 'icon', tooltip: false }, { 'class': 'hidden md:inline-flex', 'aria-describedby': 'resource-title' })
    expect(wrapper.classes()).toContain('hidden')
    expect(wrapper.get('button').classes()).not.toContain('hidden')
    expect(wrapper.get('button').attributes('aria-describedby')).toBe('resource-title')
  })
})
