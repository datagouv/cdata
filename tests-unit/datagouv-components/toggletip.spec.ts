// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Toggletip from '~/datagouv-components/src/components/Toggletip.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(props: Record<string, unknown>) {
  return mount(Toggletip, {
    props,
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('the button of a Toggletip', () => {
  it('is a round icon button by default', () => {
    expect(render({}).get('button').classes()).toEqual(expect.arrayContaining(['w-8', 'h-8', 'rounded-full', 'justify-center']))
  })

  // The caller styles the button itself, a Tag passed with `as` for instance: nothing of the
  // default button is left, even with an empty class.
  it('takes only the classes it is given', () => {
    const classes = render({ buttonClass: '' }).get('button').classes()
    expect(classes).not.toContain('w-8')
    expect(classes).not.toContain('justify-center')
  })

  it('keeps the default classes but not the round size when unstyled', () => {
    const classes = render({ styledButton: false }).get('button').classes()
    expect(classes).not.toContain('w-8')
    expect(classes).toContain('justify-center')
  })
})
