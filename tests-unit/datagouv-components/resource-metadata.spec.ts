// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import Metadata from '~/datagouv-components/src/components/ResourceAccordion/Metadata.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { Resource } from '~/datagouv-components/src/types/resources'

const resource = {
  id: 'resource',
  title: 'communes.csv',
  url: 'https://example.com/communes.csv',
  filetype: 'file',
  type: 'main',
  format: 'csv',
  mime: 'text/csv',
  filesize: 1024,
  extras: {},
  created_at: '2024-01-01T00:00:00Z',
  last_modified: '2024-01-01T00:00:00Z',
} as unknown as Resource

function mountMetadata(props: { encoding?: string | null, separator?: string | null }) {
  return mount(Metadata, {
    props: { resource, ...props },
    global: {
      provide: { [configKey as symbol]: { baseUrl: 'http://www.test' } },
      stubs: { AppLink: { props: ['to'], template: '<a :href="to"><slot /></a>' }, ClientOnly: true },
    },
  })
}

beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr-FR')
})

it('gives the encoding and names the separator of a tabular file', () => {
  const text = mountMetadata({ encoding: 'utf-8', separator: ';' }).text()
  expect(text).toContain('Encodageutf-8')
  expect(text).toContain('Séparateurpoint-virgule')
})

it('quotes a separator it has no name for', () => {
  expect(mountMetadata({ encoding: 'utf-8', separator: '#' }).text()).toContain('Séparateur« # »')
})

it('leaves both out when the file was not analysed', () => {
  const text = mountMetadata({}).text()
  expect(text).not.toContain('Encodage')
  expect(text).not.toContain('Séparateur')
})
