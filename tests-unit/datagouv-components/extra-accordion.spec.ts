// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ExtraAccordion from '~/datagouv-components/src/components/ExtraAccordion.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(extra: Record<string, unknown> | null) {
  return mount(ExtraAccordion, {
    props: { buttonText: 'Voir les extras', titleText: 'Extras', titleLevel: 'h3', extra },
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

async function open(extra: Record<string, unknown>) {
  const wrapper = render(extra)
  await wrapper.get('button').trigger('click')
  return wrapper.get('[data-testid="extra-list"]')
}

describe('ExtraAccordion', () => {
  it('is hidden without extras', () => {
    expect(render(null).find('header').exists()).toBe(false)
    expect(render({}).find('header').exists()).toBe(false)
  })

  it('shows a string as is and anything else as its JSON', async () => {
    const list = await open({ 'geop:theme': 'Transports', 'dcat:spatial_resolution': 1000, 'nested': { a: 1 } })
    expect(list.findAll('dd').map(dd => dd.text())).toEqual(['Transports', '1000', '{"a":1}'])
  })

  it.each([null, ''])('shows an empty value (%j) as a dash, read as not filled in', async (value) => {
    const list = await open({ 'harvest:remote_id': value })
    expect(list.get('dd').text()).toBe('—Non renseigné')
  })
})
