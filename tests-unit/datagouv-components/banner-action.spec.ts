// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import BannerAction from '~/datagouv-components/src/components/BannerAction.vue'
import BrandedButton from '~/datagouv-components/src/components/BrandedButton.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(props: Record<string, unknown>, onClick = () => {}) {
  return mount(BannerAction, {
    props: { type: 'primary', ...props },
    slots: {
      default: 'Protégez votre compte avec un code en plus de votre mot de passe.',
      button: () => h(BrandedButton, { onClick }, () => 'Configurer'),
    },
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('the actions of a BannerAction', () => {
  it('are named by the title, so a short label is announced with what it acts on', () => {
    const wrapper = render({ title: 'Authentification deux facteurs' })
    const group = wrapper.get('[role="group"]')
    expect(group.find('button').text()).toBe('Configurer')
    const titleId = group.attributes('aria-labelledby')
    expect(titleId).toBeTruthy()
    expect(wrapper.get(`[id="${titleId}"]`).text()).toBe('Authentification deux facteurs')
  })

  it('form no group without a title to name it', () => {
    const wrapper = render({})
    expect(wrapper.find('button').text()).toBe('Configurer')
    expect(wrapper.find('[role="group"]').exists()).toBe(false)
    expect(wrapper.find('[aria-labelledby]').exists()).toBe(false)
  })

  // `aria-disabled` rather than `disabled`: the button stays focusable, to read why
  it('are disabled with the banner', async () => {
    let clicks = 0
    const wrapper = render({ title: 'Créer un DOI', disabled: true }, () => clicks++)
    const button = wrapper.get('button')
    expect(button.attributes('aria-disabled')).toBe('true')
    await button.trigger('click')
    expect(clicks).toBe(0)
  })

  it('stay enabled in an enabled banner', async () => {
    let clicks = 0
    const wrapper = render({ title: 'Créer un DOI' }, () => clicks++)
    const button = wrapper.get('button')
    expect(button.attributes('aria-disabled')).toBeUndefined()
    await button.trigger('click')
    expect(clicks).toBe(1)
  })
})
