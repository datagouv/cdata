// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import HelpToggletip from '~/datagouv-components/src/components/HelpToggletip.vue'
import { configKey } from '~/datagouv-components/src/config'

function render(slots: Record<string, string>) {
  return mount(HelpToggletip, {
    props: { label: 'Qualité des métadonnées' },
    slots,
    global: {
      provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' } },
    },
  })
}

describe('the button of a HelpToggletip', () => {
  it('takes the full width when it holds content under the label, like a score', () => {
    expect(render({ default: '<div>score</div>' }).get('button').classes()).toContain('w-full')
  })

  it('fits its label otherwise', () => {
    expect(render({}).get('button').classes()).not.toContain('w-full')
  })
})
