// @vitest-environment happy-dom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Downloads from '~/datagouv-components/src/components/ResourceAccordion/Downloads.vue'
import PreviewError from '~/datagouv-components/src/components/ResourceAccordion/PreviewError.vue'
import PreviewWrapper from '~/datagouv-components/src/components/ResourceAccordion/PreviewWrapper.vue'
import ResourceAccordion from '~/datagouv-components/src/components/ResourceAccordion/ResourceAccordion.vue'
import ResourceMainAction from '~/datagouv-components/src/components/ResourceExplorer/ResourceMainAction.vue'
import { configKey } from '~/datagouv-components/src/config'
import type { Dataset } from '~/datagouv-components/src/types/datasets'
import type { Resource } from '~/datagouv-components/src/types/resources'

// The menu layout depends on browser geometry, which is not part of this test.
vi.mock('@floating-ui/vue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@floating-ui/vue')>()
  return { ...actual, useFloating: () => ({ floatingStyles: {} }) }
})

enableAutoUnmount(afterEach)

const originalUrl = 'https://resource.invalid/data.csv.gz'
const generatedUrl = 'https://resource.invalid/data.parquet'
const dataset = { page: 'https://resource.invalid/dataset', organization: null } as Dataset
const global = {
  provide: { [configKey as symbol]: { name: 'data.gouv.fr', baseUrl: 'https://resource.invalid', apiBase: 'https://resource.invalid/api' } },
  stubs: { SchemaBadge: true, teleport: true },
}

function gzipResource(mime: string): Resource {
  return {
    id: 'gzip',
    title: 'Déclarations',
    type: 'main',
    checksum: null,
    created_at: '2026-01-01T00:00:00Z',
    description: null,
    harvest: null,
    geopf: null,
    mime: 'application/gzip',
    internal: {},
    preview_url: '',
    schema: null,
    latest: originalUrl,
    url: originalUrl,
    filetype: 'remote',
    format: 'gz',
    filesize: null,
    last_modified: '2026-01-01T00:00:00Z',
    metrics: { views: 0 },
    extras: {
      'analysis:content-length': 4875,
      'check:headers:content-type': mime,
      'check:headers:content-length': 75,
      'check:status': 200,
      'analysis:parsing:parquet_url': generatedUrl,
      'analysis:parsing:parquet_size': 2048,
    },
  }
}

const downloadLink = `a[href="${originalUrl}"]`
const derivedLink = `a[href="${generatedUrl}"]`

describe.each([
  { name: 'confirmed gzip', mime: 'application/gzip', size: '75,0 o' },
  { name: 'unknown original size', mime: 'text/csv', size: '' },
])('$name', ({ mime, size }) => {
  it('renders the accordion format line and keeps the original download link', () => {
    const wrapper = mount(ResourceAccordion, { props: { dataset, resource: gzipResource(mime) }, global })
    const formatLine = wrapper.get('header .subheaders-infos').text()
    expect(formatLine).toContain(size ? `Format gz (${size})` : 'Format gz')
    if (!size) expect(formatLine).not.toContain('(')
    expect(formatLine).not.toContain('4,8 Ko')
    expect(wrapper.get('[data-testid="download-gzip"]').attributes('href')).toBe(originalUrl)
  })

  it('shows only the available original size in Downloads, alongside the derived size', () => {
    const wrapper = mount(Downloads, { props: { dataset, resource: gzipResource(mime) }, global })
    expect(wrapper.get(downloadLink).text()).toBe(size ? `Format gz - ${size}` : 'Format gz')
    expect(wrapper.get(derivedLink).text()).toContain('2,0 Ko')
  })

  it('shows only the available original size in the explorer download menu', async () => {
    const wrapper = mount(ResourceMainAction, { props: { dataset, resource: gzipResource(mime) }, global, attachTo: document.body })
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click')
    await flushPromises()
    const original = wrapper.get(`${downloadLink}[download]`)
    expect(original.text()).toMatch(size ? /Format gz\s*75,0 o/ : /^Format gz$/)
    expect(wrapper.get(derivedLink).text()).toContain('2,0 Ko')
  })
})

it('keeps the decoded-size guard and the opt-in preview action', async () => {
  const load = vi.fn().mockResolvedValue('contents')
  const wrapper = mount(PreviewWrapper, {
    props: { resource: gzipResource('application/gzip'), maxSize: 100, fileType: 'CSV', load },
    global,
    slots: { 'too-large-action': '<button @click="params.force()">Forcer</button>' },
  })
  expect(wrapper.getComponent(PreviewError).props('errorType')).toBe('too_large')
  expect(load).not.toHaveBeenCalled()
  await wrapper.findAll('button').find(button => button.text() === 'Forcer')!.trigger('click')
  expect(load).toHaveBeenCalledOnce()
})
