// @vitest-environment happy-dom
import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ThemeList from '~/datagouv-components/src/components/ThemeList.vue'
import { configKey } from '~/datagouv-components/src/config'

// The real Toggletip teleports its panel to #tooltips: the target must be in the
// document (before the mount) and is cleaned up between tests. Toggletip also
// needs the components config (ClientOnly reads it).
function mountThemeList(themes: Array<{ uri: string, label?: string, scheme?: { uri: string, label: string } }>) {
  const tooltips = document.createElement('div')
  tooltips.id = 'tooltips'
  document.body.appendChild(tooltips)
  return mount(ThemeList, {
    props: { themes },
    global: {
      provide: {
        [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'http://www.test', apiBase: 'http://api.test' },
      },
    },
  })
}

afterEach(() => {
  document.getElementById('tooltips')?.remove()
})

// A chip is the Tag root, as the Toggletip button (a real button) when a label
// hides the URI, or a plain span when the URI is already the text.
type Chip = ReturnType<typeof chips>[number]

function chips(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('button.rounded-xl, span.rounded-xl')
}

// The Toggletip panel of a chip, found through the aria-controls the button
// links to (set once the panel is mounted, a tick later).
function panelOf(chip: Pick<Chip, 'attributes'>) {
  const controls = chip.attributes('aria-controls')
  if (!controls) return null
  return document.getElementById(controls)
}

describe('ThemeList', () => {
  it('shows each scheme as a muted prefix of the label', async () => {
    const wrapper = mountThemeList([
      // Scheme labels are the real ones from the udata vocabulary bundle (#4188): the INSPIRE
      // scheme ships its full title, not a shorthand.
      { uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols', scheme: { uri: 'http://inspire.ec.europa.eu/theme', label: 'Registre de thème INSPIRE' } },
      { uri: 'http://data.europa.eu/bna/c_dd313021', label: 'Observation de la terre et environnement', scheme: { uri: 'http://data.europa.eu/bna/asd487ae75', label: 'High-value dataset categories' } },
    ])
    await nextTick()
    expect(chips(wrapper)).toHaveLength(2)
    const first = chips(wrapper).at(0)
    expect(first?.get('.text-gray-secondary').text()).toContain('Registre de thème INSPIRE')
    expect(first?.text()).toBe('Registre de thème INSPIRE\u00A0:\u00A0Usage des sols')
  })

  it('keeps the uri out of the text and reveals it in the infobulle on click', async () => {
    const wrapper = mountThemeList([{ uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols' }])
    const chip = chips(wrapper).at(0)!
    expect(chip.text()).not.toContain('http')

    // headlessui links the button once the panel is mounted, a tick later.
    await nextTick()
    expect(chip.attributes('aria-expanded')).toBe('false')
    const panel = panelOf(chip)
    expect(panel).toBeTruthy()
    expect(panel?.style.display).toBe('none')

    await chip.trigger('click')
    await nextTick()
    expect(chip.attributes('aria-expanded')).toBe('true')
    expect(panel!.style.display).not.toBe('none')
    expect(panel!.textContent).toContain('URI')
    expect(panel!.textContent).toContain('http://inspire.ec.europa.eu/theme/lu')
  })

  it('shows a bare label for a theme without a scheme', async () => {
    const wrapper = mountThemeList([{ uri: 'http://example.org/theme/custom', label: 'Transports doux' }])
    const chip = chips(wrapper).at(0)!
    expect(chip.text()).toBe('Transports doux')

    await chip.trigger('click')
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true')
    expect(panelOf(wrapper.find('button'))!.textContent).toContain('http://example.org/theme/custom')
  })

  it('treats an empty or whitespace label as missing', () => {
    const wrapper = mountThemeList([{
      uri: 'http://example.org/theme/custom',
      label: '   ',
      scheme: { uri: 'http://example.org/scheme', label: 'Custom' },
    }])
    const chip = chips(wrapper).at(0)!
    // No label to prefix, and no hidden text: the URI is the chip.
    expect(chip.get('.text-gray-secondary').text()).toContain('Custom')
    expect(chip.text()).toBe('Custom\u00A0:\u00A0http://example.org/theme/custom')
    // Nothing is hidden, so nothing toggles anything: a plain span, not a button.
    expect(wrapper.find('button').exists()).toBe(false)
    expect(chip.element.tagName).toBe('SPAN')
  })

  it('falls back to the uri when a theme carries no label', () => {
    const wrapper = mountThemeList([{ uri: 'http://example.org/theme/custom' }])
    const chip = chips(wrapper).at(0)!
    expect(chip.text()).toBe('http://example.org/theme/custom')
    // Already visible: an infobulle would only repeat it, and nothing toggles.
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('makes a chip with a hidden uri a native button, reachable by the keyboard', async () => {
    const wrapper = mountThemeList([{ uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols' }])
    await nextTick()
    // The chip is a real button (Toggletip trigger): natively in the tab order.
    expect(chips(wrapper).at(0)!.element.tagName).toBe('BUTTON')
  })

  it('reveals the URI with a click, not with an unexpected tabindex', async () => {
    const wrapper = mountThemeList([{ uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols' }])
    await nextTick()
    expect(chips(wrapper).at(0)!.attributes('tabindex')).toBeUndefined()
  })

  it('keeps a chip whose uri is already the text out of the tab order', () => {
    const wrapper = mountThemeList([{ uri: 'http://example.org/theme/custom' }])
    const chip = chips(wrapper).at(0)!
    expect(chip.element.tagName).toBe('SPAN')
    expect(chip.attributes('tabindex')).toBeUndefined()
  })

  it('renders one chip per entry, even two with the same URI and label', () => {
    const wrapper = mountThemeList([
      { uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols', scheme: { uri: 'http://inspire.ec.europa.eu/theme', label: 'Registre de thème INSPIRE' } },
      { uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols', scheme: { uri: 'http://inspire.ec.europa.eu/theme', label: 'Registre de thème INSPIRE' } },
    ])
    expect(chips(wrapper)).toHaveLength(2)
    expect(chips(wrapper).at(0)!.text()).toBe(chips(wrapper).at(1)!.text())
  })

  it('names the disclosure in the chip title, like the other infobulles', async () => {
    const wrapper = mountThemeList([{ uri: 'http://inspire.ec.europa.eu/theme/lu', label: 'Usage des sols' }])
    await nextTick()
    expect(chips(wrapper).at(0)!.attributes('title')).toBe('Afficher l\'URI de la thématique')
    // The uri-only chip has nothing to disclose: no title either.
    const plain = mountThemeList([{ uri: 'http://example.org/theme/custom' }])
    expect(chips(plain).at(0)!.attributes('title')).toBeUndefined()
  })

  it('drops a scheme prefix that is only whitespace away', async () => {
    const wrapper = mountThemeList([{ uri: 'http://example.org/theme/custom', label: 'Transports doux', scheme: { uri: 'http://example.org/scheme', label: '   ' } }])
    const chip = chips(wrapper).at(0)!
    expect(chip.text()).toBe('Transports doux')

    await chip.trigger('click')
    const panel = panelOf(chips(wrapper).at(0)!)
    expect(panel!.textContent).toContain('http://example.org/theme/custom')
  })

  it('renders empty when given no themes', () => {
    const wrapper = mountThemeList([])
    expect(chips(wrapper)).toHaveLength(0)
  })
})
