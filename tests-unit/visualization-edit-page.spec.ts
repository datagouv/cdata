// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref, Suspense } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Indicator, Visualization } from '@datagouv/components-next'
import EditPage from '~/pages/admin/beta/visualizations/[id].vue'
import type { VisualizationDrafts } from '~/utils/visualizationDrafts'

vi.mock('@datagouv/components-next', async (importOriginal) => {
  const { defineComponent } = await import('vue')
  return {
    ...await importOriginal<object>(),
    LoadingBlock: defineComponent({
      props: { status: String, data: { type: null } },
      setup: (props, { slots }) => () => props.data ? slots.default?.({ data: props.data }) : null,
    }),
  }
})

vi.mock('~/components/Visualizations/VisualizationEditor.vue', async () => {
  const { defineComponent } = await import('vue')
  return { default: defineComponent({ name: 'VisualizationEditor', props: { modelValue: { type: Object, required: true }, initialVisualization: { type: Object } }, render: () => null }) }
})

vi.mock('~/components/Breadcrumbs/BreadcrumbItem.vue', async () => {
  const { defineComponent } = await import('vue')
  return { default: defineComponent({ render: () => null }) }
})

const indicator = {
  id: 'i1',
  title: 'Logements',
  description: 'En France',
  private: false,
  owner: { id: 'u' },
  organization: null,
  extras: {},
  content: { class: 'Indicator', resource_id: 'r1', column: null, aggregate: 'count', filters: null, unit: null, unit_position: 'suffix' },
} as unknown as Indicator

const translationsLoaded = ref(0)
const loaded = ref<Visualization | null>(null)

beforeEach(() => {
  translationsLoaded.value = 0
  loaded.value = indicator
  vi.stubGlobal('useRoute', () => ({ params: { id: 'i1' } }))
  vi.stubGlobal('useAPI', async () => ({ data: loaded, status: ref('success') }))
  // A t that depends on a reactive catalog, as the real one does while its translations load.
  vi.stubGlobal('useTranslation', () => ({ t: (key: string) => `${key}${'​'.repeat(translationsLoaded.value)}`, locale: 'fr' }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function mountPage() {
  const wrapper = mount(defineComponent({ render: () => h(Suspense, null, { default: () => h(EditPage) }) }), {
    global: {
      mocks: { $t: (key: string) => key },
      components: { Breadcrumb: { render: () => null } },
    },
  })
  await flushPromises()
  return wrapper
}

function editedDrafts(wrapper: Awaited<ReturnType<typeof mountPage>>): VisualizationDrafts {
  return wrapper.getComponent({ name: 'VisualizationEditor' }).props('modelValue') as VisualizationDrafts
}

describe('the visualization edit page', () => {
  it('keeps the unsaved edits when the translations arrive late', async () => {
    const wrapper = await mountPage()
    editedDrafts(wrapper).indicator.title = 'Titre modifié'

    translationsLoaded.value++
    await flushPromises()

    expect(editedDrafts(wrapper).indicator.title).toBe('Titre modifié')
  })

  it('builds the drafts again from another loaded visualization', async () => {
    const wrapper = await mountPage()
    editedDrafts(wrapper).indicator.title = 'Titre modifié'

    loaded.value = { ...indicator, title: 'Rechargé' }
    await flushPromises()

    expect(editedDrafts(wrapper).indicator.title).toBe('Rechargé')
  })
})
