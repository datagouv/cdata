// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TechnicalValue from '~/datagouv-components/src/components/TechnicalValue.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(props: Record<string, unknown>) {
  return mount(TechnicalValue, {
    props: { value: '5c4ae55a634f4117716d5656', ...props },
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('the copy button of a TechnicalValue', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('is named after the description of the value, next to a link', () => {
    const button = render({ href: 'https://www.data.gouv.fr/api/1/datasets/r/1', description: 'l\'URL stable de « Fichier 2024 »' }).get('button')
    expect(button.attributes('aria-label')).toBe('Copier l\'URL stable de « Fichier 2024 »')
  })

  it('is named after the value and its description, when the value is the button', () => {
    const button = render({ description: 'l\'identifiant de « Fichier 2024 »' }).get('button')
    expect(button.text()).toContain('5c4ae55a634f4117716d5656')
    expect(button.get('.sr-only').text()).toBe('Copier l\'identifiant de « Fichier 2024 »')
  })

  it('confirms the copy whatever the value', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const wrapper = render({ description: 'l\'identifiant' })
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toBe('Copié !')
  })

  it('is left out without a description', () => {
    expect(render({}).find('button').exists()).toBe(false)
  })
})
