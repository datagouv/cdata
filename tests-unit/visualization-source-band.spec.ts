// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VisualizationSourceBand from '~/components/Visualizations/VisualizationSourceBand.vue'

vi.mock('~/utils/auth', () => ({ isMeAdmin: () => true }))
vi.mock('~/components/ProducerSelect.vue', () => ({ default: { render: () => null } }))
vi.mock('@datagouv/components-next', async importOriginal => ({
  ...await importOriginal<object>(),
  SearchableSelect: { render: () => null },
  useHasTabularData: () => () => true,
}))

type Deferred = { url: string, resolve: (value: unknown) => void }
let pending: Array<Deferred> = []

function answer(url: string, value: unknown) {
  const request = pending.find(deferred => deferred.url === url)
  if (!request) throw new Error(`No pending request to ${url}`)
  pending = pending.filter(deferred => deferred !== request)
  request.resolve(value)
  return flushPromises()
}

function mountBand() {
  const wrapper = mount(VisualizationSourceBand, {
    props: {
      'producer': null,
      'dataset': null,
      'resourceId': 'r1',
      'columnCount': null,
      'statusId': 'source-status-id',
      'onUpdate:dataset': (dataset: unknown) => wrapper.setProps({ dataset } as never),
      'onUpdate:resourceId': (resourceId: string) => wrapper.setProps({ resourceId }),
    },
    global: { mocks: { $t: (key: string) => key } },
  })
  return wrapper
}

const DATASET_OF_R1 = { id: 'd1', title: 'Jeu de r1' }

beforeEach(() => {
  pending = []
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { chartsApiBase: '' } }))
  vi.stubGlobal('$fetch', {
    create: () => (url: string) => new Promise(resolve => pending.push({ url, resolve })),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('VisualizationSourceBand resolves the dataset of an opened resource', () => {
  it('sets the dataset of the resource', async () => {
    const wrapper = mountBand()
    await answer('/api/2/datasets/resources/r1/', { resource: { id: 'r1', title: 'r1' }, dataset_id: 'd1' })
    await answer('/api/2/datasets/d1/', DATASET_OF_R1)

    expect(wrapper.emitted('update:dataset')).toEqual([[DATASET_OF_R1]])
  })

  it('drops the dataset of a resource left while it was resolved', async () => {
    const wrapper = mountBand()
    await answer('/api/2/datasets/resources/r1/', { resource: { id: 'r1', title: 'r1' }, dataset_id: 'd1' })
    await wrapper.setProps({ resourceId: 'r2' })
    await answer('/api/2/datasets/d1/', DATASET_OF_R1)

    expect(wrapper.emitted('update:dataset')).toBeUndefined()
  })

  it('keeps a dataset picked by hand while the resource was resolved', async () => {
    const wrapper = mountBand()
    await answer('/api/2/datasets/resources/r1/', { resource: { id: 'r1', title: 'r1' }, dataset_id: 'd1' })
    const picked = { id: 'd2', title: 'Choisi à la main' }
    await wrapper.setProps({ dataset: picked } as never)
    await answer('/api/2/datasets/d1/', DATASET_OF_R1)

    expect(wrapper.emitted('update:dataset')).toBeUndefined()
    expect(wrapper.props('dataset')).toEqual(picked)
  })
})

describe('VisualizationSourceBand', () => {
  it('exposes the selected resource', async () => {
    const wrapper = mountBand()
    const resource = { id: 'r1', title: 'r1' }
    await answer('/api/2/datasets/resources/r1/', { resource, dataset_id: 'd1' })

    expect(wrapper.emitted('update:resource')).toEqual([[resource]])
  })

  it('gives its status the id the publish button points to', () => {
    const wrapper = mountBand()

    expect(wrapper.get('[data-testid="source-status"]').attributes('id')).toBe('source-status-id')
  })
})
