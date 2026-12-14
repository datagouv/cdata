// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DatasetSpatialSection from '~/datagouv-components/src/components/DatasetInformation/DatasetSpatialSection.vue'
import type { DatasetV2WithFullObject } from '~/datagouv-components/src/types/datasets'

function render(extras: Record<string, unknown>) {
  return mount(DatasetSpatialSection, {
    props: { dataset: { spatial: null, extras } as DatasetV2WithFullObject },
  })
}

describe('DatasetSpatialSection', () => {
  it('is hidden without any spatial metadata', () => {
    expect(render({}).find('section').exists()).toBe(false)
  })

  it('shows the harvested spatial resolution, even as the only spatial metadata', () => {
    expect(render({ dcat: { spatial_resolution: '50.0 m' } }).text()).toContain('50.0 m')
  })
})
