// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Chart, ChartDraft, ColumnDefinition, DataSeries, Indicator, TranslationFunction } from '@datagouv/components-next'
import VisualizationEditor from '~/components/Visualizations/VisualizationEditor.vue'
import VisualizationFilters from '~/components/Visualizations/VisualizationFilters.vue'
import { chooseResource, draftsFrom, newDrafts } from '~/utils/visualizationDrafts'
import type { VisualizationDrafts } from '~/utils/visualizationDrafts'
import type { VisualizationToolResult } from '~/utils/assistant'

const mocks = vi.hoisted(() => ({
  toast: { success: vi.fn(), warning: vi.fn() },
  getProfile: vi.fn(),
  capturedImage: 'data:image/png;base64,AAAA' as string | null,
}))

vi.mock('~/utils/auth', () => ({ isMeAdmin: () => true }))

vi.mock('@datagouv/components-next', async (importOriginal) => {
  const { defineComponent, h } = await import('vue')
  return {
    ...await importOriginal<object>(),
    toast: mocks.toast,
    useGetProfile: () => mocks.getProfile,
    buildColumnsFromProfile: (profile: { columns: Array<ColumnDefinition> }) => profile.columns,
    SearchableSelect: defineComponent({
      name: 'SearchableSelect',
      props: { label: String, options: Array, modelValue: { type: null }, errorText: { type: null } },
      setup: props => () => h('div', { 'data-label': props.label }, [h('input'), props.errorText as string | undefined]),
    }),
  }
})

vi.mock('@datagouv/components-next/chart', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    VisualizationViewer: defineComponent({
      name: 'VisualizationViewer',
      props: { visualization: { type: Object, required: true } },
      setup: (props, { expose }) => {
        // The contract of the real viewer: an indicator has no image.
        expose({ capture: async () => (props.visualization as { content: { class: string } }).content.class === 'Chart' ? mocks.capturedImage : null })
        return () => h('div', { class: 'viewer-stub' })
      },
    }),
  }
})

vi.mock('~/components/Assistant/ChatPanel.vue', async () => {
  const { defineComponent } = await import('vue')
  return { __esModule: true, default: defineComponent({ name: 'ChatPanel', render: () => null }) }
})

vi.mock('~/components/Visualizations/VisualizationSourceBand.vue', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({
      name: 'VisualizationSourceBand',
      props: { producer: { type: null }, dataset: { type: null }, resourceId: String, resource: { type: null }, columnCount: { type: null }, statusId: String, locked: Boolean },
      emits: ['update:producer', 'update:dataset', 'update:resourceId', 'update:resource', 'retry'],
      render: () => null,
    }),
  }
})

const t: TranslationFunction = key => key

const COLUMNS: Array<ColumnDefinition> = [
  { name: 'nom_region', type: 'text', values: 18 },
  { name: 'Nombre de logements', type: 'number' },
]

type Deferred = { resolve: (value: unknown) => void, reject: (error: unknown) => void }
let profileRequests: Record<string, Deferred> = {}

function answerProfile(id: string, columns: Array<ColumnDefinition>) {
  const request = profileRequests[id]
  if (!request) throw new Error(`No pending profile for ${id}`)
  request.resolve({ columns })
  return flushPromises()
}

const api = vi.fn()
const fileApi = vi.fn()

beforeEach(() => {
  profileRequests = {}
  mocks.capturedImage = 'data:image/png;base64,AAAA'
  mocks.getProfile.mockImplementation((id: string) => new Promise((resolve, reject) => {
    profileRequests[id] = { resolve, reject }
  }))
  api.mockImplementation(async (_url: string, options: { body: string }) => ({ id: 'v1', ...JSON.parse(options.body) }))
  fileApi.mockResolvedValue(undefined)
  vi.stubGlobal('useNuxtApp', () => ({ $api: api, $fileApi: fileApi }))
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { assistantEnabled: true } }))
  vi.stubGlobal('fetch', async () => ({ blob: async () => new Blob(['png']) }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function draftsOn(resourceId: string): VisualizationDrafts {
  const drafts = newDrafts({ organization: null, owner: 'u' }, t)
  chooseResource(drafts, resourceId)
  return reactive(drafts)
}

const passthrough = { setup: (_: unknown, { slots }: { slots: { default?: () => unknown } }) => () => slots.default?.() }

async function mountEditor(drafts: VisualizationDrafts, initialVisualization?: Chart | Indicator) {
  const wrapper = mount(VisualizationEditor, {
    props: { modelValue: drafts, initialVisualization },
    attachTo: document.body,
    global: {
      mocks: { $t: (key: string, params: Record<string, string> = {}) => key.replace(/\{(\w+)\}/g, (_, name: string) => params[name] ?? '') },
      components: { ClientOnly: passthrough, Required: { render: () => null }, RequiredExplanation: { render: () => null } },
    },
  })
  await flushPromises()
  return wrapper
}

type Editor = Awaited<ReturnType<typeof mountEditor>>

async function chooseClass(wrapper: Editor, visualizationClass: 'Chart' | 'Indicator') {
  await wrapper.get(`[data-testid="visualization-type"] input[value="${visualizationClass}"]`).setValue()
  await flushPromises()
}

function fieldByLabel(wrapper: Editor, text: string) {
  const label = wrapper.findAll('label').find(label => label.text() === text)
  if (!label) throw new Error(`No label « ${text} »`)
  return wrapper.get(`[id="${label.attributes('for')}"]`)
}

function publishButton(wrapper: Editor) {
  const button = wrapper.findAll('button').find(button => button.text().startsWith('Publier'))
  if (!button) throw new Error('No publish button')
  return button
}

async function publish(wrapper: Editor) {
  await publishButton(wrapper).trigger('click')
  await flushPromises()
}

function button(wrapper: Editor, text: string) {
  const found = wrapper.findAll('button').find(node => node.text() === text)
  if (!found) throw new Error(`No button « ${text} »`)
  return found
}

function selectLabelled(wrapper: Editor, label: string) {
  return wrapper.findAllComponents({ name: 'SearchableSelect' }).filter(select => select.props('label') === label)
}

function seriesLegends(wrapper: Editor) {
  return wrapper.findAll('[data-testid="chart-series"] fieldset').map(node => node.find('legend').text())
}

async function addSeriesByHand(wrapper: Editor) {
  await button(wrapper, 'Ajouter une série').trigger('click')
  await flushPromises()
}

function chart(series: Array<Pick<DataSeries, 'resource_id'> & Partial<DataSeries>>): Chart {
  return {
    id: 'c1',
    title: 'Logements',
    description: 'Par région',
    private: false,
    owner: { id: 'u' },
    organization: null,
    extras: {},
    content: {
      class: 'Chart',
      x_axis: { column_x: 'nom_region', type: 'discrete', sort_x_by: null, sort_x_direction: null, limit: null },
      y_axis: { label: null, min: null, max: null, unit: null, unit_position: null },
      series: series.map(serie => ({ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', column_x_name_override: null, filters: null, ...serie })),
    },
  } as unknown as Chart
}

function indicator(content: Partial<Indicator['content']>): Indicator {
  return {
    id: 'i1',
    title: 'Logements',
    description: 'En France',
    private: false,
    owner: { id: 'u' },
    organization: null,
    extras: {},
    content: { class: 'Indicator', resource_id: 'r1', column: null, aggregate: 'count', filters: null, unit: null, unit_position: 'suffix', ...content },
  } as unknown as Indicator
}

function xAxisOptions(wrapper: Editor) {
  const xAxis = wrapper.findAllComponents({ name: 'SearchableSelect' }).find(select => select.props('label') === 'Choisir quoi afficher')
  return (xAxis!.props('options') as Array<ColumnDefinition>).map(option => option.name)
}

async function sendAssistantResult(wrapper: Editor, result: VisualizationToolResult) {
  wrapper.getComponent({ name: 'ChatPanel' }).vm.$emit('visualization-result', result)
  await flushPromises()
}

describe('VisualizationEditor', () => {
  it('renders one source band for both types', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)

    await chooseClass(wrapper, 'Indicator')

    expect(wrapper.findAllComponents({ name: 'VisualizationSourceBand' })).toHaveLength(1)
  })

  it('previews the draft of the active class', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)

    await chooseClass(wrapper, 'Indicator')

    expect(wrapper.getComponent({ name: 'VisualizationViewer' }).props('visualization')).toMatchObject({ content: { class: 'Indicator', resource_id: 'r1' } })
  })

  it('publishes an indicator, public, without image nor warning', async () => {
    const drafts = draftsOn('r1')
    drafts.private = true
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await chooseClass(wrapper, 'Indicator')
    drafts.indicator.title = 'Logements'
    drafts.indicator.description = 'En France'

    await publish(wrapper)

    expect(api).toHaveBeenCalledWith('/api/1/visualizations/', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(api.mock.calls[0]![1].body)).toMatchObject({ private: false, content: { class: 'Indicator', aggregate: 'count', resource_id: 'r1' } })
    expect(fileApi).not.toHaveBeenCalled()
    expect(mocks.toast.warning).not.toHaveBeenCalled()
    expect(mocks.toast.success).toHaveBeenCalledWith('Visualisation publiée !')
  })

  it('publishes a chart with the captured image', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'

    await publish(wrapper)

    expect(JSON.parse(api.mock.calls[0]![1].body)).toMatchObject({ private: false, content: { class: 'Chart', x_axis: { column_x: 'nom_region' } } })
    expect(fileApi).toHaveBeenCalledWith('/api/1/visualizations/v1/image/', expect.objectContaining({ method: 'POST' }))
    expect(mocks.toast.warning).not.toHaveBeenCalled()
    expect(mocks.toast.success).toHaveBeenCalledWith('Visualisation publiée !')
    expect(publishButton(wrapper).text()).toBe('Publier les modifications')
  })

  it('tells its page the id of the visualization it creates, and edits it from then on', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'
    expect(wrapper.text()).toContain('Créer une visualisation')

    await publish(wrapper)

    expect(wrapper.emitted('created')).toEqual([['v1']])
    expect(wrapper.text()).toContain('Modifier la visualisation')
    expect(wrapper.text()).toContain('Assistant de modification de visualisation')
    expect(wrapper.text()).not.toContain('Créer une visualisation')

    await publish(wrapper)

    expect(api).toHaveBeenLastCalledWith('/api/1/visualizations/v1/', expect.objectContaining({ method: 'PATCH' }))
    expect(wrapper.emitted('created')).toHaveLength(1)
  })

  it('warns when a chart image cannot be captured', async () => {
    mocks.capturedImage = null
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'

    await publish(wrapper)

    expect(fileApi).not.toHaveBeenCalled()
    expect(mocks.toast.warning).toHaveBeenCalledWith('La visualisation est publiée sans image : son aperçu n’a pas pu être capturé.')
  })

  it('keeps the type changeable once saved, and turns the saved chart into an indicator without image', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'
    await publish(wrapper)
    fileApi.mockClear()

    const chooser = wrapper.get('[data-testid="visualization-type"]')
    expect(chooser.get('input[value="Indicator"]').attributes('disabled')).toBeUndefined()
    expect(chooser.text()).not.toContain('Le type ne peut plus être modifié')
    await chooseClass(wrapper, 'Indicator')
    await publish(wrapper)

    expect(api).toHaveBeenLastCalledWith('/api/1/visualizations/v1/', expect.objectContaining({ method: 'PATCH' }))
    expect(JSON.parse(api.mock.lastCall![1].body)).toMatchObject({ title: 'Mon indicateur', description: 'Par région', content: { class: 'Indicator', resource_id: 'r1' } })
    expect(fileApi).not.toHaveBeenCalled()
    expect(mocks.toast.success).toHaveBeenLastCalledWith('Visualisation mise à jour !')
  })

  it('disables the manual form and the source band while publishing, then enables them again', async () => {
    let answer: (value: unknown) => void = () => {}
    api.mockImplementation((_url: string, options: { body: string }) => new Promise((resolve) => {
      answer = () => resolve({ id: 'v1', ...JSON.parse(options.body) })
    }))
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'
    // The browser disables every control of a disabled fieldset, which happy-dom does not compute.
    const fields = wrapper.get('[data-testid="manual-form-fields"]')
    for (const control of ['input[value="Indicator"]', 'input[value="line"]', '[data-label="Choisir quoi afficher"] input', 'textarea']) expect(fields.find(control).exists()).toBe(true)
    const sourceBand = wrapper.getComponent({ name: 'VisualizationSourceBand' })
    expect(fields.attributes('disabled')).toBeUndefined()
    expect(sourceBand.props('locked')).toBe(false)

    await publish(wrapper)

    expect(api).toHaveBeenCalledOnce()
    expect(fields.attributes('disabled')).toBeDefined()
    expect(sourceBand.props('locked')).toBe(true)

    answer(undefined)
    await flushPromises()

    expect(fields.attributes('disabled')).toBeUndefined()
    expect(sourceBand.props('locked')).toBe(false)
  })

  it('asks for a column before publishing a sum indicator', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await chooseClass(wrapper, 'Indicator')
    drafts.indicator.description = 'En France'
    await fieldByLabel(wrapper, 'Calcul').setValue('sum')

    await publish(wrapper)

    expect(api).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Choisissez une colonne pour ce calcul.')
  })

  it('asks for the Y column of a sum series before publishing a chart, and previews no empty axes', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await chooseClass(wrapper, 'Indicator')
    await fieldByLabel(wrapper, 'Calcul').setValue('sum')
    await chooseClass(wrapper, 'Chart')
    drafts.chart.description = 'Par région'
    await flushPromises()

    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: '' })
    expect(wrapper.findComponent({ name: 'VisualizationViewer' }).exists()).toBe(false)
    expect(wrapper.get('[data-testid="chart-preview-block"]').text()).toContain('Choisissez une colonne Y pour afficher le graphique.')

    await publish(wrapper)

    expect(api).not.toHaveBeenCalled()
    const columnY = wrapper.get('[data-label="Colonne Y"]')
    expect(columnY.text()).toBe('Choisissez une colonne pour ce calcul.')
    expect(columnY.element.contains(document.activeElement)).toBe(true)
    const warning = wrapper.get('[data-testid="chart-publish-warnings"] [role="alert"]').text()
    expect(warning).not.toContain('Titre et description obligatoires')
    expect(warning).toContain('À compléter : Colonne Y.')
  })

  it('publishes the chart once the missing Y column is chosen', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await chooseClass(wrapper, 'Indicator')
    await fieldByLabel(wrapper, 'Calcul').setValue('sum')
    await chooseClass(wrapper, 'Chart')
    drafts.chart.description = 'Par région'
    await publish(wrapper)

    wrapper.findAllComponents({ name: 'SearchableSelect' }).find(select => select.props('label') === 'Colonne Y')!.vm.$emit('update:modelValue', COLUMNS[1])
    await flushPromises()

    expect(wrapper.find('[data-testid="chart-publish-warnings"]').exists()).toBe(false)
    expect(wrapper.get('[data-label="Colonne Y"]').text()).toBe('')
    expect(wrapper.findComponent({ name: 'VisualizationViewer' }).exists()).toBe(true)
    await publish(wrapper)
    expect(JSON.parse(api.mock.calls[0]![1].body).content.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: 'Nombre de logements' })
  })

  it('asks for the column to show of a raw values series, not for the column of a calculation', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r2', aggregate_y: null, column_y: '' }])
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', COLUMNS)
    await answerProfile('r2', COLUMNS)

    await publish(wrapper)

    expect(api).not.toHaveBeenCalled()
    expect(wrapper.findAll('[data-label="Colonne Y"]').map(select => select.text())).toEqual(['', 'Choisissez la colonne à afficher.'])
  })

  it('does not bring the Y column error back after a round trip through Indicator', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await chooseClass(wrapper, 'Indicator')
    await fieldByLabel(wrapper, 'Calcul').setValue('sum')
    await chooseClass(wrapper, 'Chart')
    await publish(wrapper)
    expect(wrapper.get('[data-label="Colonne Y"]').text()).toBe('Choisissez une colonne pour ce calcul.')

    await chooseClass(wrapper, 'Indicator')
    expect(wrapper.find('[data-testid="chart-publish-warnings"]').exists()).toBe(false)
    await chooseClass(wrapper, 'Chart')

    expect(drafts.chart.series[0]).toMatchObject({ aggregate_y: 'sum', column_y: '' })
    expect(wrapper.get('[data-label="Colonne Y"]').text()).toBe('')
    expect(wrapper.find('[data-testid="chart-publish-warnings"]').exists()).toBe(false)
  })

  describe('a series on another resource of the chart', () => {
    const OTHER_COLUMNS: Array<ColumnDefinition> = [
      { name: 'département', type: 'text' },
      { name: 'population', type: 'number' },
    ]
    const opened = () => chart([{ resource_id: 'r1' }, { resource_id: 'r2', column_y: '' }])
    const columnYSelects = (wrapper: Editor) => wrapper.findAllComponents({ name: 'SearchableSelect' }).filter(select => select.props('label') === 'Colonne Y')

    it('offers the columns of its own resource, and blocks publishing until its Y column is chosen there', async () => {
      const wrapper = await mountEditor(reactive(draftsFrom(opened(), t)), opened())
      await answerProfile('r1', COLUMNS)
      await answerProfile('r2', OTHER_COLUMNS)

      const [first, second] = columnYSelects(wrapper)
      expect((first!.props('options') as Array<ColumnDefinition>).map(option => option.name)).toEqual(['Nombre de logements'])
      expect((second!.props('options') as Array<ColumnDefinition>).map(option => option.name)).toEqual(['population'])
      expect(wrapper.get('[data-testid="chart-preview-block"]').text()).toContain('Choisissez une colonne Y pour afficher le graphique.')

      await publish(wrapper)

      expect(api).not.toHaveBeenCalled()
      expect(first!.text()).toBe('')
      expect(second!.text()).toBe('Choisissez une colonne pour ce calcul.')
      expect(second!.element.contains(document.activeElement)).toBe(true)
      expect(wrapper.get('[data-testid="chart-publish-warnings"] [role="alert"]').text()).toContain('À compléter : Colonne Y.')

      second!.vm.$emit('update:modelValue', OTHER_COLUMNS[1])
      await flushPromises()
      await publish(wrapper)

      expect(JSON.parse(api.mock.calls[0]![1].body).content.series[1]).toMatchObject({ resource_id: 'r2', aggregate_y: 'sum', column_y: 'population' })
    })

    it('disables the calculations of its own resource without number column', async () => {
      const wrapper = await mountEditor(reactive(draftsFrom(opened(), t)), opened())
      await answerProfile('r1', COLUMNS)
      await answerProfile('r2', [{ name: 'département', type: 'text' }])

      const calculations = wrapper.findAll('label').filter(label => label.text() === 'Calcul').map(label => wrapper.get(`[id="${label.attributes('for')}"]`))
      const disabled = (select: typeof calculations[number]) => select.findAll('option').filter(option => option.attributes('disabled') !== undefined).map(option => option.attributes('value'))
      expect(disabled(calculations[0]!)).toEqual([])
      expect(disabled(calculations[1]!)).toEqual(['sum', 'avg', 'min', 'max'])
    })

    it.each([
      ['pending', () => Promise.resolve()],
      ['failed', () => {
        profileRequests.r2!.reject(new Error('500'))
        return flushPromises()
      }],
    ])('is saved as it is while the profile of its resource is %s', async (_status, settleR2) => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = await mountEditor(reactive(draftsFrom(opened(), t)), opened())
      await answerProfile('r1', COLUMNS)
      await settleR2()

      expect(wrapper.findComponent({ name: 'VisualizationViewer' }).exists()).toBe(true)
      expect(wrapper.getComponent({ name: 'ChatPanel' }).vm.$attrs.visualization).toMatchObject({ content: { class: 'Chart' } })
      await publish(wrapper)

      expect(api).toHaveBeenCalledWith('/api/1/visualizations/c1/', expect.objectContaining({ method: 'PATCH' }))
      expect(JSON.parse(api.mock.calls[0]![1].body).content.series[1]).toEqual(opened().content.series[1])
    })
  })

  it('names the title and the description in the publish warning when one of them is missing', async () => {
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { assistantEnabled: false } }))
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)

    await publish(wrapper)

    const warning = wrapper.get('[data-testid="chart-publish-warnings"] [role="alert"]').text()
    expect(warning).toContain('Titre et description obligatoires pour publier')
    expect(warning).toContain('À compléter : Description.')
  })

  it('only lists the column in the publish warning of an indicator whose title and description are filled', async () => {
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { assistantEnabled: false } }))
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await chooseClass(wrapper, 'Indicator')
    drafts.indicator.description = 'En France'
    await fieldByLabel(wrapper, 'Calcul').setValue('sum')

    await publish(wrapper)

    const warning = wrapper.get('[data-testid="chart-publish-warnings"] [role="alert"]').text()
    expect(warning).not.toContain('Titre et description obligatoires')
    expect(warning).toContain('À compléter : Colonne.')
  })

  it('opens the manual tab to focus the first missing field from the assistant tab', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)
    expect(wrapper.get('[data-testid="assistant-panel"]').isVisible()).toBe(true)

    await publish(wrapper)

    expect(document.activeElement).toBe(fieldByLabel(wrapper, 'Description').element)
  })

  it('focuses the first missing field once the manual form is enabled again, and a second click meanwhile sends nothing', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)
    const fields = wrapper.get('[data-testid="manual-form-fields"]').element
    const description = fieldByLabel(wrapper, 'Description').element
    const disabledOnFocus: Array<boolean> = []
    description.addEventListener('focus', () => disabledOnFocus.push(fields.hasAttribute('disabled')))

    const button = publishButton(wrapper)
    await Promise.all([button.trigger('click'), button.trigger('click')])
    await flushPromises()

    expect(api).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(description)
    expect(disabledOnFocus).toEqual([false])
  })

  it('cannot publish a chart before its columns arrive, and points to the source status', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))

    const button = publishButton(wrapper)
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('aria-describedby')).toBe(wrapper.getComponent({ name: 'VisualizationSourceBand' }).props('statusId'))
  })

  it.each([
    ['pending', () => Promise.resolve()],
    ['failed', () => {
      profileRequests.r3!.reject(new Error('500'))
      return flushPromises()
    }],
  ])('cannot publish while the profile of the newly chosen resource is %s, and points to the source status', async (_status, settleR3) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const opened = chart([{ resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    await answerProfile('r1', COLUMNS)
    expect(publishButton(wrapper).attributes('aria-disabled')).toBeUndefined()

    wrapper.getComponent({ name: 'VisualizationSourceBand' }).vm.$emit('update:resourceId', 'r3')
    await flushPromises()
    await settleR3()

    const button = publishButton(wrapper)
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('aria-describedby')).toBe(wrapper.getComponent({ name: 'VisualizationSourceBand' }).props('statusId'))
    await publish(wrapper)
    expect(api).not.toHaveBeenCalled()
  })

  it('cannot publish while the profile of the resource newly chosen for an indicator is pending', async () => {
    const opened = indicator({})
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', COLUMNS)
    expect(publishButton(wrapper).attributes('aria-disabled')).toBeUndefined()

    wrapper.getComponent({ name: 'VisualizationSourceBand' }).vm.$emit('update:resourceId', 'r3')
    await flushPromises()

    expect(publishButton(wrapper).attributes('aria-disabled')).toBe('true')
    await publish(wrapper)
    expect(api).not.toHaveBeenCalled()
  })

  it.each([
    ['chart', chart([{ resource_id: 'r1' }]), { x_axis: { column_x: 'nom_region' }, series: [{ column_y: 'Nombre de logements' }] }],
    ['indicator', indicator({ aggregate: 'sum', column: 'Nombre de logements' }), { column: 'Nombre de logements' }],
  ])('publishes an opened %s whose profile failed, with its stored columns', async (_class, opened, storedColumns) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    profileRequests.r1!.reject(new Error('500'))
    await flushPromises()
    drafts[drafts.class === 'Chart' ? 'chart' : 'indicator'].title = 'Titre corrigé'
    await flushPromises()

    expect(publishButton(wrapper).attributes('aria-disabled')).toBeUndefined()
    await publish(wrapper)

    const [url, options] = api.mock.calls[0]!
    expect(url).toBe(`/api/1/visualizations/${opened.id}/`)
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toMatchObject({ title: 'Titre corrigé', content: { class: opened.content.class } })
    expect(JSON.parse(options.body).content).toMatchObject(storedColumns)
  })

  it('publishes an opened chart whose profile failed once turned into an indicator', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const opened = chart([{ resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    profileRequests.r1!.reject(new Error('500'))
    await flushPromises()
    await chooseClass(wrapper, 'Indicator')
    drafts.indicator.title = 'Titre corrigé'
    await flushPromises()

    expect(publishButton(wrapper).attributes('aria-disabled')).toBeUndefined()
    await publish(wrapper)

    const [url, options] = api.mock.calls[0]!
    expect(url).toBe(`/api/1/visualizations/${opened.id}/`)
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toMatchObject({ title: 'Titre corrigé', content: { class: 'Indicator', resource_id: 'r1', aggregate: 'sum', column: 'Nombre de logements' } })
  })

  it('cannot publish a chart whose series differ in type, and points to the banner', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r1', type: 'line' }])
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', COLUMNS)

    const button = publishButton(wrapper)
    expect(button.text()).toBe('Publier les modifications')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('aria-describedby')).toBe(wrapper.get('[data-testid="chart-mixed-series"]').attributes('id'))
  })

  it('keeps the other resources of a multi-resource chart', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r2' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)

    expect(mocks.getProfile).toHaveBeenCalledWith('r1')
    expect(mocks.getProfile).toHaveBeenCalledWith('r2')
    await answerProfile('r1', COLUMNS)
    await answerProfile('r2', [{ name: 'département', type: 'text' }])

    expect(xAxisOptions(wrapper)).toEqual(['nom_region', 'Nombre de logements', 'département'])

    wrapper.getComponent({ name: 'VisualizationSourceBand' }).vm.$emit('update:resourceId', 'r3')
    await flushPromises()

    expect(drafts.chart.series.map(serie => serie.resource_id)).toEqual(['r3', 'r2'])
    await answerProfile('r3', [{ name: 'commune', type: 'text' }])
    expect(xAxisOptions(wrapper)).toEqual(['commune', 'département'])
  })

  it('offers an X column shared by two resources of the chart once', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r2' }])
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', COLUMNS)
    await answerProfile('r2', [{ name: 'nom_region', type: 'text' }, { name: 'population', type: 'number' }])

    expect(xAxisOptions(wrapper)).toEqual(['nom_region', 'Nombre de logements', 'population'])
  })

  it('saves an opened chart unchanged when its column is missing from its profile, but for the documented normalisations', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r1', column_y: null, aggregate_y: 'count' } as unknown as DataSeries])
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', [{ name: 'nom_region', type: 'text' }])

    await publish(wrapper)

    const [sumSerie, countSerie] = opened.content.series
    expect(JSON.parse(api.mock.calls[0]![1].body).content).toEqual({
      ...opened.content,
      // The form shows an empty label and a suffix unit by default; a count series counts the X column.
      y_axis: { ...opened.content.y_axis, label: '', unit_position: 'suffix' },
      series: [sumSerie, { ...countSerie, column_y: 'nom_region' }],
    })
  })

  it('saves an opened indicator unchanged when its column is missing from its profile', async () => {
    const opened = indicator({ aggregate: 'sum', column: 'colonne_disparue' })
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', COLUMNS)

    await publish(wrapper)

    expect(api).toHaveBeenCalledWith('/api/1/visualizations/i1/', expect.objectContaining({ method: 'PATCH' }))
    expect(JSON.parse(api.mock.calls[0]![1].body).content).toEqual(opened.content)
  })

  it('warns that an update_chart result was not applied while the page shows an indicator', async () => {
    const drafts = draftsOn('r1')
    drafts.class = 'Indicator'
    const wrapper = await mountEditor(drafts)

    await sendAssistantResult(wrapper, { toolCallId: 't', kind: 'update', patch: { title: 'Autre', content: { class: 'Chart' } } })

    expect(drafts.indicator.title).toBe('Mon indicateur')
    expect(mocks.toast.warning).toHaveBeenCalledWith('Le résultat de l’assistant n’a pas été appliqué : la visualisation affichée n’est pas un graphique.')
  })

  it('warns that the type the assistant asks for was not applied to a chart of averages, and applies the title', async () => {
    const drafts = draftsOn('r1')
    drafts.chart.series[0]!.aggregate_y = 'avg'
    const wrapper = await mountEditor(drafts)

    await sendAssistantResult(wrapper, { toolCallId: 't', kind: 'update', patch: { title: 'Autre', content: { class: 'Chart', type: 'pie' } } })

    expect(drafts.chart.chart_type).not.toBe('pie')
    expect(drafts.chart.title).toBe('Autre')
    expect(mocks.toast.warning).toHaveBeenCalledWith('Le type de graphique proposé par l’assistant n’a pas été appliqué : les séries du graphique ne le permettent plus.')
  })

  it('warns that a result for another resource was not applied', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    const created = { title: 'Autre', description: '', content: { class: 'Indicator', resource_id: 'r2', column: null, aggregate: 'count', filters: null, unit: null, unit_position: 'suffix' } } as const

    await sendAssistantResult(wrapper, { toolCallId: 't', kind: 'create', visualization: created, value: null })

    expect(drafts.class).toBe('Chart')
    expect(mocks.toast.warning).toHaveBeenCalledWith('Le résultat de l’assistant n’a pas été appliqué : la ressource a changé pendant sa réponse.')
  })

  it('warns that a create_indicator result was not applied on a saved chart, and keeps the chart', async () => {
    const opened = chart([{ resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    const created = { title: 'Total', description: '', content: { class: 'Indicator', resource_id: 'r1', column: null, aggregate: 'count', filters: null, unit: null, unit_position: 'suffix' } } as const

    await sendAssistantResult(wrapper, { toolCallId: 't', kind: 'create', visualization: created, value: null })

    expect(drafts.class).toBe('Chart')
    expect(drafts.indicator.title).not.toBe('Total')
    expect(mocks.toast.warning).toHaveBeenCalledWith('Le résultat de l’assistant n’a pas été appliqué : il propose un indicateur, alors que la visualisation enregistrée est un graphique.')
  })

  it('warns that a create_chart result was not applied on a saved indicator, and keeps the indicator', async () => {
    const opened = indicator({})
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    const created = { title: 'Autre', description: '', content: { class: 'Chart', x_axis: { column_x: 'nom_region', type: 'discrete', sort_x_by: null, sort_x_direction: null, limit: null }, y_axis: { label: null, min: null, max: null, unit: null, unit_position: null }, series: [{ type: 'histogram', column_y: 'Nombre de logements', aggregate_y: 'sum', resource_id: 'r1', column_x_name_override: null, filters: null }] } } satisfies ChartDraft

    await sendAssistantResult(wrapper, { toolCallId: 't', kind: 'create', visualization: created, value: null })

    expect(drafts.class).toBe('Indicator')
    expect(drafts.chart.title).not.toBe('Autre')
    expect(mocks.toast.warning).toHaveBeenCalledWith('Le résultat de l’assistant n’a pas été appliqué : il propose un graphique, alors que la visualisation enregistrée est un indicateur.')
  })

  it('applies an assistant result for the resource shown without warning', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    const created = { title: 'Total', description: '', content: { class: 'Indicator', resource_id: 'r1', column: null, aggregate: 'count', filters: null, unit: null, unit_position: 'suffix' } } as const

    await sendAssistantResult(wrapper, { toolCallId: 't', kind: 'create', visualization: created, value: null })

    expect(drafts.class).toBe('Indicator')
    expect(mocks.toast.warning).not.toHaveBeenCalled()
  })

  it('shows the stored X and Y columns that the profile lacks', async () => {
    const opened = chart([{ resource_id: 'r1', column_y: 'colonne_disparue' }])
    opened.content.x_axis.column_x = 'x_disparue'
    const wrapper = await mountEditor(reactive(draftsFrom(opened, t)), opened)
    await answerProfile('r1', COLUMNS)

    const select = (label: string) => wrapper.findAllComponents({ name: 'SearchableSelect' }).find(component => component.props('label') === label)
    expect(select('Choisir quoi afficher')?.props('modelValue')).toMatchObject({ name: 'x_disparue' })
    expect(select('Colonne Y')?.props('modelValue')).toMatchObject({ name: 'colonne_disparue' })
  })

  it('fills the default X column when the columns arrive after a switch', async () => {
    const drafts = draftsOn('r1')
    drafts.class = 'Indicator'
    const wrapper = await mountEditor(drafts)

    await chooseClass(wrapper, 'Chart')
    expect(drafts.chart.x_axis.column_x).toBe('')
    await answerProfile('r1', COLUMNS)

    expect(drafts.chart.x_axis.column_x).toBe('nom_region')
  })

  it('adds a series and moves the focus to its calculation', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)

    await addSeriesByHand(wrapper)

    expect(seriesLegends(wrapper)).toEqual(['Série 1', 'Série 2'])
    expect(document.activeElement).toBe(wrapper.get('[data-testid="series-1"] select').element)
  })

  it('labels each series only once there are several', async () => {
    const wrapper = await mountEditor(draftsOn('r1'))
    await answerProfile('r1', COLUMNS)

    expect(wrapper.get('[data-testid="chart-series"] > legend').text()).toBe('Séries')
    expect(seriesLegends(wrapper)).toEqual([])

    await addSeriesByHand(wrapper)

    expect(seriesLegends(wrapper)).toEqual(['Série 1', 'Série 2'])
  })

  it('stops adding series at eight', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)

    for (let added = 1; added < 8; added++) await addSeriesByHand(wrapper)

    expect(drafts.chart.series).toHaveLength(8)
    const add = button(wrapper, 'Ajouter une série')
    expect(add.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get(`[id="${add.attributes('aria-describedby')}"]`).text()).toBe('8 séries au plus')
    await addSeriesByHand(wrapper)
    expect(drafts.chart.series).toHaveLength(8)
  })

  it('does not add a series while the columns load', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)

    expect(button(wrapper, 'Ajouter une série').attributes('aria-disabled')).toBe('true')
    await addSeriesByHand(wrapper)
    expect(drafts.chart.series).toHaveLength(1)

    await answerProfile('r1', COLUMNS)
    expect(button(wrapper, 'Ajouter une série').attributes('aria-disabled')).toBeUndefined()
  })

  // A failed profile means unknown columns: a new series could pick none.
  it('does not add a series while the profile of the resource failed', async () => {
    const opened = chart([{ resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    profileRequests.r1!.reject(new Error('500'))
    await flushPromises()

    expect(button(wrapper, 'Ajouter une série').attributes('aria-disabled')).toBe('true')
    await addSeriesByHand(wrapper)
    expect(drafts.chart.series).toHaveLength(1)
  })

  it('removes a series and moves the focus to the add button', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    expect(wrapper.find('[aria-label="Supprimer la série 1"]').exists()).toBe(false)
    await addSeriesByHand(wrapper)
    const second = drafts.chart.series[1]

    await wrapper.get('[aria-label="Supprimer la série 1"]').trigger('click')
    await flushPromises()

    expect(drafts.chart.series).toEqual([second])
    expect(wrapper.find('[aria-label="Supprimer la série 1"]').exists()).toBe(false)
    expect(document.activeElement).toBe(button(wrapper, 'Ajouter une série').element)
  })

  it('moves the focus to the previous calculation when a series is removed while the columns load', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r1', column_y: 'nom_region' }, { resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)

    await wrapper.get('[aria-label="Supprimer la série 3"]').trigger('click')
    await flushPromises()

    expect(drafts.chart.series).toHaveLength(2)
    expect(document.activeElement).toBe(wrapper.get('[data-testid="series-1"] select').element)
  })

  it('names the series of the Y sort once there are two of them', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.x_axis.sort_combined = 'axis_y-asc'
    await flushPromises()
    expect(wrapper.text()).toContain('Compter - Ascendant')

    await addSeriesByHand(wrapper)

    expect(wrapper.text()).toContain('Compter (série 1) - Ascendant')
  })

  it('names the first drawn series in the Y sort, past a series without column', async () => {
    const opened = chart([{ resource_id: 'r1', column_y: null }, { resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    await answerProfile('r1', COLUMNS)
    drafts.chart.x_axis.sort_combined = 'axis_y-asc'
    await flushPromises()

    expect(wrapper.text()).toContain('Nombre de logements (série 2) - Ascendant')
  })

  it('names the first drawn series in the Y sort, past a series whose profile failed', async () => {
    const opened = chart([{ resource_id: 'r2' }, { resource_id: 'r1' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    profileRequests.r2!.reject(new Error('500'))
    await answerProfile('r1', COLUMNS)
    drafts.chart.x_axis.sort_combined = 'axis_y-asc'
    await flushPromises()

    expect(wrapper.text()).toContain('Nombre de logements (série 2) - Ascendant')
  })

  it('keeps a stored column the resource no longer has in its selector', async () => {
    const opened = chart([{ resource_id: 'r1', column_y: 'disparue' }])
    const stored = { ...opened, content: { ...opened.content, x_axis: { ...opened.content.x_axis, column_x: 'ancienne' } } }
    const wrapper = await mountEditor(reactive(draftsFrom(stored, t)), stored)
    await answerProfile('r1', COLUMNS)

    expect(selectLabelled(wrapper, 'Choisir quoi afficher')[0]!.props('modelValue')).toMatchObject({ name: 'ancienne' })
    expect(selectLabelled(wrapper, 'Colonne Y')[0]!.props('modelValue')).toMatchObject({ name: 'disparue' })
  })

  it('does not lock a sound chart that got a series after a type change', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'

    await wrapper.get('[data-testid="chart-type"] input[value="line"]').setValue()
    await addSeriesByHand(wrapper)

    expect(wrapper.find('[data-testid="chart-mixed-series"]').exists()).toBe(false)
    await publish(wrapper)
    expect(JSON.parse(api.mock.calls[0]![1].body).content.series.map((serie: DataSeries) => serie.type)).toEqual(['line', 'line'])
  })

  it('turns the X axis discrete when the pie is chosen, and says why continuous is disabled', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await fieldByLabel(wrapper, 'Type').setValue('continuous')

    await wrapper.get('[data-testid="chart-type"] input[value="pie"]').setValue()

    const xType = fieldByLabel(wrapper, 'Type')
    expect((xType.element as HTMLSelectElement).value).toBe('discrete')
    expect(xType.get('option[value="continuous"]').element.matches(':disabled')).toBe(true)
    expect(wrapper.get(`[id="${xType.attributes('aria-describedby')}"]`).text()).toBe('L’axe X d’un camembert ou d’un donut est discret : une part par valeur.')

    await wrapper.get('[data-testid="chart-type"] input[value="line"]').setValue()
    expect(fieldByLabel(wrapper, 'Type').attributes('aria-describedby')).toBeUndefined()
  })

  it('cannot add a series to a donut, and says why', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)

    await wrapper.get('[data-testid="chart-type"] input[value="donut"]').setValue()

    const add = button(wrapper, 'Ajouter une série')
    expect(add.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get(`[id="${add.attributes('aria-describedby')}"]`).text()).toBe('Un camembert ou un donut n’a qu’une seule série.')
    await addSeriesByHand(wrapper)
    expect(drafts.chart.series).toHaveLength(1)
  })

  it('offers no average, minimum or maximum to the series of a pie, and says why', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)

    await wrapper.get('[data-testid="chart-type"] input[value="pie"]').setValue()

    const calculation = fieldByLabel(wrapper, 'Calcul')
    const disabled = calculation.findAll('option').filter(option => option.element.matches(':disabled')).map(option => option.attributes('value'))
    expect(disabled).toEqual(['avg', 'min', 'max'])
    expect(wrapper.get(`[id="${calculation.attributes('aria-describedby')}"]`).text()).toBe('Un camembert ou un donut ne montre que des valeurs brutes, une somme ou un comptage.')
  })

  it('leaves the Y styles of a pie disabled and kept, but not its unit', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    await fieldByLabel(wrapper, 'Label de l’axe Y').setValue('Logements')

    await wrapper.get('[data-testid="chart-type"] input[value="pie"]').setValue()

    // happy-dom does not disable the controls of a disabled fieldset: its own state is checked.
    const styles = () => fieldByLabel(wrapper, 'Label de l’axe Y').element.closest('fieldset')!
    expect(styles().disabled).toBe(true)
    // A slice's value shows its unit in the tooltip.
    expect(fieldByLabel(wrapper, 'Unité').element.closest('fieldset')?.disabled ?? false).toBe(false)
    expect(wrapper.get(`[id="${styles().getAttribute('aria-describedby')}"]`).text()).toBe('Le label et les bornes de l’axe Y sont sans effet sur un camembert ou un donut.')

    await wrapper.get('[data-testid="chart-type"] input[value="histogram"]').setValue()

    expect(styles().disabled).toBe(false)
    expect((fieldByLabel(wrapper, 'Label de l’axe Y').element as HTMLInputElement).value).toBe('Logements')
    expect(wrapper.text()).not.toContain('Le label et les bornes de l’axe Y sont sans effet sur un camembert ou un donut.')
  })

  it('publishes a pie with every series of type pie on a discrete X axis', async () => {
    const drafts = draftsOn('r1')
    const wrapper = await mountEditor(drafts)
    await answerProfile('r1', COLUMNS)
    drafts.chart.description = 'Par région'

    await wrapper.get('[data-testid="chart-type"] input[value="pie"]').setValue()
    await publish(wrapper)

    const { content } = JSON.parse(api.mock.calls[0]![1].body)
    expect(content.series.map((serie: DataSeries) => serie.type)).toEqual(['pie'])
    expect(content.x_axis.type).toBe('discrete')
  })

  it('previews a stored mixed chart as saved and locks its chart types and its filter', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r1', type: 'line' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    await answerProfile('r1', COLUMNS)

    drafts.chart.x_axis.limit = 5
    await flushPromises()

    const banner = wrapper.get('[data-testid="chart-publish-warnings"] [data-testid="chart-mixed-series"]')
    expect(wrapper.getComponent({ name: 'VisualizationViewer' }).props('visualization')).toEqual(opened)
    expect(banner.text()).toContain('L’aperçu montre la visualisation enregistrée : vos modifications n’y apparaissent pas.')
    expect(wrapper.findAll('[data-testid="chart-type"] input').map(input => input.attributes('disabled'))).toEqual(['', '', '', '', ''])
    expect(wrapper.get('[data-testid="chart-type"]').attributes('aria-describedby')).toBe(banner.attributes('id'))
    const filters = wrapper.getComponent(VisualizationFilters)
    expect(filters.attributes('disabled')).toBe('')
    expect(filters.attributes('aria-describedby')).toBe(banner.attributes('id'))
    expect(publishButton(wrapper).attributes('aria-disabled')).toBe('true')
  })

  it('unlocks a stored mixed chart once the series that differ are removed, and previews the form', async () => {
    const opened = chart([{ resource_id: 'r1' }, { resource_id: 'r1', type: 'line' }])
    const drafts = reactive(draftsFrom(opened, t))
    const wrapper = await mountEditor(drafts, opened)
    await answerProfile('r1', COLUMNS)

    await wrapper.get('[aria-label="Supprimer la série 1"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="chart-mixed-series"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-testid="chart-type"] input').map(input => input.attributes('disabled'))).toEqual([undefined, undefined, undefined, undefined, undefined])
    expect(wrapper.getComponent(VisualizationFilters).attributes('disabled')).toBeUndefined()
    expect((wrapper.get('[data-testid="chart-type"] input[value="line"]').element as HTMLInputElement).checked).toBe(true)
    expect(wrapper.getComponent({ name: 'VisualizationViewer' }).props('visualization')).not.toEqual(opened)
    await publish(wrapper)
    expect(JSON.parse(api.mock.calls[0]![1].body).content.series.map((serie: DataSeries) => serie.type)).toEqual(['line'])
  })
})
