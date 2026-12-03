// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { nextTick, toValue } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFloating } from '@floating-ui/vue'
import Listbox from '~/datagouv-components/src/components/Form/Listbox.vue'

vi.mock('@floating-ui/vue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@floating-ui/vue')>()
  return { ...actual, useFloating: vi.fn(actual.useFloating) }
})

type Fruit = { id: string, label: string }
const FRUITS: Array<Fruit> = [{ id: 'apple', label: 'Pomme' }, { id: 'pear', label: 'Poire' }]

const mounted: Array<ReturnType<typeof mount>> = []

function mountListbox(props: Record<string, unknown> = {}) {
  const wrapper = mount(Listbox, {
    props: { modelValue: FRUITS[0], options: FRUITS, displayValue: (fruit: unknown) => (fruit as Fruit | null)?.label ?? '', ...props },
    attachTo: document.body,
  })
  mounted.push(wrapper)
  return wrapper
}

function floatingOptions() {
  const options = vi.mocked(useFloating).mock.calls.at(-1)![2]!
  return { placement: toValue(options.placement), middleware: toValue(options.middleware)!.map(middleware => middleware && middleware.name) }
}

describe('Listbox', () => {
  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
    vi.clearAllMocks()
  })

  it('opens below its input-styled button by default, with a visible label', async () => {
    const wrapper = mountListbox({ label: 'Fruit' })

    expect(floatingOptions()).toEqual({ placement: undefined, middleware: ['autoPlacement'] })
    const button = wrapper.find('button')
    expect(button.classes()).toContain('input')
    expect(button.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('label').classes()).not.toContain('sr-only')
    await button.trigger('click')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
  })

  it('keeps the given placement, flipping it only when it lacks room', () => {
    mountListbox({ placement: 'top-start' })

    expect(floatingOptions()).toEqual({ placement: 'top-start', middleware: ['offset', 'flip'] })
  })

  it('cannot be opened when disabled', async () => {
    const wrapper = mountListbox({ disabled: true })

    const button = wrapper.find('button')
    expect(button.attributes('disabled')).toBeDefined()
    await button.trigger('click')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(0)
  })

  it('styles the button and the width of its options with the given classes', async () => {
    const wrapper = mountListbox({ buttonClass: 'pill', optionsWidthClass: 'w-[230px]' })

    const button = wrapper.find('button')
    expect(button.classes()).toEqual(['pill'])
    await button.trigger('click')
    const options = wrapper.find('[role="listbox"]')
    expect(options.classes()).toContain('w-[230px]')
    expect(options.classes()).not.toContain('min-w-80')
  })

  it('can hide its label while the button keeps it in its accessible name', async () => {
    const wrapper = mountListbox({ label: 'Fruit', hideLabel: true })

    await nextTick()
    const label = wrapper.find('label')
    expect(label.classes()).toContain('sr-only')
    const name = wrapper.find('button').attributes('aria-labelledby')!.split(' ').map(id => document.getElementById(id)!.textContent!.trim()).join(' ')
    expect(name).toBe('Fruit Pomme')
  })
})
