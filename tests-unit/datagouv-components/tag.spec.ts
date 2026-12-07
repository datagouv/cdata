// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Tag from '~/datagouv-components/src/components/Tag.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(props: Record<string, unknown>) {
  return mount(Tag, {
    props,
    slots: { default: 'transports-collectifs-urbains' },
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

// happy-dom lays nothing out: the text box is made wider than its container by hand.
function cutText(wrapper: ReturnType<typeof render>) {
  const text = wrapper.get('.text-ellipsis').element
  Object.defineProperty(text, 'scrollWidth', { value: 200 })
  Object.defineProperty(text, 'clientWidth', { value: 100 })
}

describe('the title of a cut Tag', () => {
  it('is the text of the tag', async () => {
    const wrapper = render({})
    cutText(wrapper)
    await wrapper.trigger('pointerenter')
    expect(wrapper.attributes('title')).toBe('transports-collectifs-urbains')
  })

  it('leaves out the action read by screen readers on a dismissible tag', async () => {
    const wrapper = render({ dismissible: true })
    cutText(wrapper)
    await wrapper.trigger('pointerenter')
    expect(wrapper.attributes('title')).toBe('transports-collectifs-urbains')
  })
})
