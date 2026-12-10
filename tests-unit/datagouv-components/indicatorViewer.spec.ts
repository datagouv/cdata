// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import IndicatorViewer from '~/datagouv-components/src/components/Visualization/IndicatorViewer.vue'
import { configKey, type PluginConfig } from '~/datagouv-components/src/config'
import type { TabularDataResponse } from '~/datagouv-components/src/functions/tabularApi'
import type { IndicatorContent, IndicatorForApi } from '~/datagouv-components/src/types/visualizations'

const { ofetchMock } = vi.hoisted(() => ({ ofetchMock: vi.fn() }))
vi.mock('ofetch', () => ({ ofetch: ofetchMock }))

const RESOURCE_ID = '847057e0-4c03-4099-85aa-9796fb6003bf'

function indicatorFixture({ title = 'Habitants de Bretagne', ...content }: Partial<Omit<IndicatorContent, 'class'>> & { title?: string } = {}): IndicatorForApi {
  return {
    title,
    description: '',
    private: false,
    extras: {},
    owner: 'user-1',
    organization: null,
    content: {
      class: 'Indicator',
      resource_id: RESOURCE_ID,
      column: 'habitants',
      aggregate: 'sum',
      filters: null,
      unit: '€',
      unit_position: 'suffix',
      ...content,
    },
  } as IndicatorForApi
}

function aggregateResponse(data: TabularDataResponse['data']): TabularDataResponse {
  return {
    data,
    links: { profile: '', swagger: '', next: null, prev: null },
    meta: { page: 1, page_size: 1 },
  }
}

// Shaped like the FetchError ofetch throws: `data` is the parsed body.
function tabularError(statusCode: number, data?: unknown) {
  return Object.assign(new Error(`[GET] /data/: ${statusCode}`), { statusCode, data })
}

function viewerConfig(searchDebounce: number) {
  return { tabularApiUrl: 'https://tabular.example.com', searchDebounce } as PluginConfig
}

function mountViewer(indicator: IndicatorForApi, size?: 'default' | 'card', searchDebounce = 0) {
  return mount(IndicatorViewer, {
    props: { indicator, size },
    global: { provide: { [configKey as symbol]: viewerConfig(searchDebounce) } },
  })
}

async function settle() {
  await vi.advanceTimersByTimeAsync(10)
  await flushPromises()
}

function valueText(wrapper: ReturnType<typeof mountViewer>): string | undefined {
  return wrapper.find('[data-testid="indicator-value"]').element.textContent?.trim()
}

function liveRegions(wrapper: ReturnType<typeof mountViewer>) {
  return wrapper.findAll('[role="status"],[role="alert"],[aria-live]')
}

function announcement(wrapper: ReturnType<typeof mountViewer>): string {
  const regions = liveRegions(wrapper)
  expect(regions).toHaveLength(1)
  return regions[0]!.text()
}

describe('IndicatorViewer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    ofetchMock.mockReset()
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr-FR')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('sends no request while rendering on the server', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 1 }]))
    const app = createSSRApp(IndicatorViewer, { indicator: indicatorFixture() })
    app.provide(configKey, viewerConfig(300))
    await renderToString(app)
    await vi.advanceTimersByTimeAsync(1000)
    expect(ofetchMock).not.toHaveBeenCalled()
  })

  it('loads once on mount, without waiting for the debounce', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 1 }]))
    mountViewer(indicatorFixture(), 'default', 300)
    await flushPromises()
    expect(ofetchMock).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(ofetchMock).toHaveBeenCalledTimes(1)
  })

  it('shows the formatted value with its unit and the title', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 1234.5 }]))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    expect(valueText(wrapper)).toBe('1\u202F234,5\u00A0€')
    expect(wrapper.text()).toContain('Habitants de Bretagne')
    expect(wrapper.find('h1,h2,h3,h4,h5,h6').exists()).toBe(false)
  })

  it('shows the title while incomplete, loading or failed, as no heading', async () => {
    const incomplete = mountViewer(indicatorFixture({ column: null }))
    await settle()
    expect(incomplete.text()).toContain('Habitants de Bretagne')

    ofetchMock.mockImplementationOnce(() => new Promise(() => {}))
    const loading = mountViewer(indicatorFixture())
    await settle()
    expect(loading.text()).toContain('Chargement…')
    expect(loading.text()).toContain('Habitants de Bretagne')

    ofetchMock.mockRejectedValueOnce(tabularError(502))
    const failed = mountViewer(indicatorFixture())
    await settle()
    expect(failed.text()).toContain('Une erreur est survenue lors du chargement de l’indicateur.')
    expect(failed.text()).toContain('Habitants de Bretagne')
    expect(failed.find('h1,h2,h3,h4,h5,h6').exists()).toBe(false)
  })

  it('puts a prefix unit before the value', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 12.5 }]))
    const wrapper = mountViewer(indicatorFixture({ unit: '≈', unit_position: 'prefix' }))
    await settle()
    expect(valueText(wrapper)).toBe('≈\u00A012,5')
  })

  it('shows only the value on a card', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 1234.5 }]))
    const wrapper = mountViewer(indicatorFixture(), 'card')
    await settle()
    expect(valueText(wrapper)).toBe('1\u202F234,5\u00A0€')
    expect(wrapper.text()).not.toContain('Habitants de Bretagne')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('says the value is unavailable on a card, without retry, when the request fails', async () => {
    ofetchMock.mockRejectedValue(tabularError(502))
    const wrapper = mountViewer(indicatorFixture(), 'card')
    await settle()
    expect(wrapper.text()).toContain('Valeur indisponible')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('says the value is unavailable on a card whatever the refusal', async () => {
    ofetchMock.mockRejectedValue(tabularError(403, {
      errors: [{ title: 'Unauthorized parameters', detail: 'Aggregation parameters `sum` are not allowed for resource \'r\'' }],
    }))
    const wrapper = mountViewer(indicatorFixture(), 'card')
    await settle()
    expect(wrapper.text()).toBe('Valeur indisponible')
  })

  it('shows no title on a card while loading', async () => {
    ofetchMock.mockImplementationOnce(() => new Promise(() => {}))
    const wrapper = mountViewer(indicatorFixture(), 'card')
    await settle()
    expect(wrapper.text()).toBe('Chargement…')
  })

  it('says the value is unavailable on a card for an incomplete indicator, without a request', async () => {
    const wrapper = mountViewer(indicatorFixture({ column: null }), 'card')
    await settle()
    expect(wrapper.text()).toBe('Valeur indisponible')
    expect(ofetchMock).not.toHaveBeenCalled()
  })

  it('does not refetch when only the unit, its position or the title changes', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 10, habitants__avg: 5 }]))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    expect(ofetchMock).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ indicator: indicatorFixture({ unit: 'hab.', unit_position: 'prefix', title: 'Autre titre' }) })
    await settle()
    expect(ofetchMock).toHaveBeenCalledTimes(1)
    expect(valueText(wrapper)).toBe('hab.\u00A010')
    expect(wrapper.text()).toContain('Autre titre')

    await wrapper.setProps({ indicator: indicatorFixture({ aggregate: 'avg' }) })
    await settle()
    expect(ofetchMock).toHaveBeenCalledTimes(2)
    expect(valueText(wrapper)).toBe('5\u00A0€')
  })

  it('keeps the latest answer when an earlier one resolves last', async () => {
    const resolvers: Array<(response: TabularDataResponse) => void> = []
    ofetchMock.mockImplementation(() => new Promise((resolve) => {
      resolvers.push(resolve)
    }))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    await wrapper.setProps({ indicator: indicatorFixture({ aggregate: 'avg' }) })
    await settle()
    expect(resolvers).toHaveLength(2)

    resolvers[1]!(aggregateResponse([{ habitants__avg: 5 }]))
    await settle()
    resolvers[0]!(aggregateResponse([{ habitants__sum: 10 }]))
    await settle()
    expect(valueText(wrapper)).toBe('5\u00A0€')
  })

  it('shows a loading state, then dims the previous value only when a reload is slow', async () => {
    let resolveSecond: (response: TabularDataResponse) => void = () => {}
    ofetchMock.mockResolvedValueOnce(aggregateResponse([{ habitants__sum: 10 }]))
    const wrapper = mountViewer(indicatorFixture())
    expect(wrapper.text()).toContain('Chargement…')
    await settle()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)

    ofetchMock.mockImplementationOnce(() => new Promise((resolve) => {
      resolveSecond = resolve
    }))
    await wrapper.setProps({ indicator: indicatorFixture({ aggregate: 'max' }) })
    await settle()
    expect(valueText(wrapper)).toBe('10\u00A0€')
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(wrapper.find('.opacity-50').exists()).toBe(false)

    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(wrapper.find('.opacity-50').exists()).toBe(true)
    expect(valueText(wrapper)).toBe('10\u00A0€')

    resolveSecond(aggregateResponse([{ habitants__max: 99 }]))
    await settle()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(valueText(wrapper)).toBe('99\u00A0€')
  })

  it('splits the value into its number and its unit, the line breaking only between them', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 1234567890.12 }]))
    const wrapper = mountViewer(indicatorFixture({ unit: 'logements', unit_position: 'suffix' }))
    await settle()
    const value = wrapper.get('[data-testid="indicator-value"]')
    expect(value.findAll('span').map(part => part.text())).toEqual(['1\u202F234\u202F567\u202F890,12', 'logements'])
    expect(value.findAll('wbr')).toHaveLength(1)
    expect(value.element.textContent).toBe('1\u202F234\u202F567\u202F890,12\u00A0logements')
  })

  it('shows one part and no break opportunity without a unit', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 5 }]))
    const wrapper = mountViewer(indicatorFixture({ unit: null }))
    await settle()
    const value = wrapper.get('[data-testid="indicator-value"]')
    expect(value.findAll('span')).toHaveLength(1)
    expect(value.find('wbr').exists()).toBe(false)
  })

  it('says there is no value when no row matches', async () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: null }]))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    expect(wrapper.text()).toContain('Aucune valeur à afficher.')
    expect(wrapper.find('[data-testid="indicator-value"]').exists()).toBe(false)
    expect(wrapper.text()).not.toMatch(/NaN|\b0\b/)
  })

  it('shows why tabular-api refused, without retry', async () => {
    ofetchMock.mockRejectedValue(tabularError(403, {
      errors: [{ title: 'Unauthorized parameters', detail: 'Aggregation parameters `sum` are not allowed for resource \'r\'' }],
    }))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    expect(wrapper.text()).toContain('Agrégation non autorisée sur cette ressource.')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('offers a retry on a server error, loading again without veil', async () => {
    ofetchMock.mockResolvedValueOnce(aggregateResponse([{ habitants__sum: 10, habitants__avg: 5 }]))
    ofetchMock.mockRejectedValueOnce(tabularError(502))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    await wrapper.setProps({ indicator: indicatorFixture({ aggregate: 'avg' }) })
    await settle()
    expect(wrapper.text()).toContain('Une erreur est survenue lors du chargement de l’indicateur.')
    expect(ofetchMock).toHaveBeenCalledTimes(2)

    let resolveRetry: (response: TabularDataResponse) => void = () => {}
    ofetchMock.mockImplementationOnce(() => new Promise((resolve) => {
      resolveRetry = resolve
    }))
    const retry = wrapper.get('button')
    expect(retry.text()).toBe('Réessayer')
    await retry.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Chargement…')
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.text()).toContain('Chargement…')
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)

    resolveRetry(aggregateResponse([{ habitants__avg: 7 }]))
    await settle()
    expect(ofetchMock).toHaveBeenCalledTimes(3)
    expect(valueText(wrapper)).toBe('7\u00A0€')
    expect(wrapper.text()).not.toContain('Une erreur est survenue')
  })

  it('does not fetch an incomplete indicator', async () => {
    const wrapper = mountViewer(indicatorFixture({ column: null }))
    await settle()
    expect(wrapper.text()).toContain('Choisissez une colonne pour afficher l’indicateur.')
    expect(ofetchMock).not.toHaveBeenCalled()
  })

  it('does not bring an older value back when a column is chosen again', async () => {
    ofetchMock.mockResolvedValueOnce(aggregateResponse([{ habitants__sum: 10 }]))
    const wrapper = mountViewer(indicatorFixture())
    await settle()
    expect(valueText(wrapper)).toBe('10\u00A0€')

    await wrapper.setProps({ indicator: indicatorFixture({ column: null }) })
    await settle()
    expect(wrapper.find('[data-testid="indicator-value"]').exists()).toBe(false)

    ofetchMock.mockImplementationOnce(() => new Promise(() => {}))
    await wrapper.setProps({ indicator: indicatorFixture({ column: 'habitants', unit: 'kg' }) })
    await settle()
    expect(wrapper.text()).toContain('Chargement…')
    expect(wrapper.find('[data-testid="indicator-value"]').exists()).toBe(false)
  })

  describe('announces each load from one status region', () => {
    it('is present and empty before the load, then holds the value once', async () => {
      let resolveLoad: (response: TabularDataResponse) => void = () => {}
      ofetchMock.mockImplementationOnce(() => new Promise((resolve) => {
        resolveLoad = resolve
      }))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      const region = wrapper.get('[role="status"]').element
      expect(announcement(wrapper)).toBe('')

      resolveLoad(aggregateResponse([{ habitants__sum: 1234.5 }]))
      await settle()
      expect(announcement(wrapper)).toBe('1\u202F234,5\u00A0€')
      expect(wrapper.get('[role="status"]').element).toBe(region)
    })

    it('holds the error instead, in the same region, with no alert beside it', async () => {
      let rejectLoad: (error: unknown) => void = () => {}
      ofetchMock.mockImplementationOnce(() => new Promise((_resolve, reject) => {
        rejectLoad = reject
      }))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      const region = wrapper.get('[role="status"]').element
      expect(announcement(wrapper)).toBe('')

      rejectLoad(tabularError(403, {
        errors: [{ title: 'Unauthorized parameters', detail: 'Aggregation parameters `sum` are not allowed for resource \'r\'' }],
      }))
      await settle()
      expect(announcement(wrapper)).toBe('Agrégation non autorisée sur cette ressource.')
      expect(wrapper.get('[role="status"]').element).toBe(region)
    })

    it('says there is no value when no row matches', async () => {
      ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: null }]))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      expect(announcement(wrapper)).toBe('Aucune valeur à afficher.')
    })

    it('empties on a reload, outside the busy veil, then holds the new value', async () => {
      let resolveSecond: (response: TabularDataResponse) => void = () => {}
      ofetchMock.mockResolvedValueOnce(aggregateResponse([{ habitants__sum: 10 }]))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      expect(announcement(wrapper)).toBe('10\u00A0€')

      ofetchMock.mockImplementationOnce(() => new Promise((resolve) => {
        resolveSecond = resolve
      }))
      await wrapper.setProps({ indicator: indicatorFixture({ aggregate: 'max' }) })
      await settle()
      await vi.advanceTimersByTimeAsync(300)
      expect(announcement(wrapper)).toBe('')
      expect(wrapper.find('[aria-busy="true"] [role="status"]').exists()).toBe(false)

      resolveSecond(aggregateResponse([{ habitants__max: 10 }]))
      await settle()
      expect(announcement(wrapper)).toBe('10\u00A0€')
    })

    it('does not announce again when only the unit changes', async () => {
      ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 10 }]))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      await wrapper.setProps({ indicator: indicatorFixture({ unit: 'hab.' }) })
      await settle()
      expect(valueText(wrapper)).toBe('10\u00A0hab.')
      expect(announcement(wrapper)).toBe('10\u00A0€')
    })

    it('asks for a column, in the same region, once the column is removed', async () => {
      ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 10 }]))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      const region = wrapper.get('[role="status"]').element

      await wrapper.setProps({ indicator: indicatorFixture({ column: null }) })
      await settle()
      expect(announcement(wrapper)).toBe('Choisissez une colonne pour afficher l’indicateur.')
      expect(wrapper.get('[role="status"]').element).toBe(region)
    })

    it('stays empty when the indicator is already incomplete at mount', async () => {
      const wrapper = mountViewer(indicatorFixture({ column: null }))
      await settle()
      expect(wrapper.text()).toContain('Choisissez une colonne pour afficher l’indicateur.')
      expect(announcement(wrapper)).toBe('')
    })

    it('empties on a retry, then holds the value', async () => {
      ofetchMock.mockRejectedValueOnce(tabularError(502))
      const wrapper = mountViewer(indicatorFixture())
      await settle()
      expect(announcement(wrapper)).toBe('Une erreur est survenue lors du chargement de l’indicateur.')

      let resolveRetry: (response: TabularDataResponse) => void = () => {}
      ofetchMock.mockImplementationOnce(() => new Promise((resolve) => {
        resolveRetry = resolve
      }))
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(announcement(wrapper)).toBe('')

      resolveRetry(aggregateResponse([{ habitants__sum: 7 }]))
      await settle()
      expect(announcement(wrapper)).toBe('7\u00A0€')
    })

    it('stays silent on a card, whatever the state', async () => {
      let resolveLoad: (response: TabularDataResponse) => void = () => {}
      ofetchMock.mockImplementationOnce(() => new Promise((resolve) => {
        resolveLoad = resolve
      }))
      const wrapper = mountViewer(indicatorFixture(), 'card')
      await settle()
      expect(wrapper.text()).toContain('Chargement…')
      expect(liveRegions(wrapper)).toHaveLength(0)
      resolveLoad(aggregateResponse([{ habitants__sum: 1 }]))
      await settle()
      expect(liveRegions(wrapper)).toHaveLength(0)
    })
  })

  it('captures no image', () => {
    ofetchMock.mockResolvedValue(aggregateResponse([{ habitants__sum: 1 }]))
    const wrapper = mountViewer(indicatorFixture())
    expect(wrapper.vm.capture()).toBeNull()
  })
})
