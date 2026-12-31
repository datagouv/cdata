// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import JsonPreview from '~/datagouv-components/src/components/ResourceAccordion/JsonPreview.client.vue'
import CopyButton from '~/datagouv-components/src/components/CopyButton.vue'
import { configKey, type PluginConfig } from '~/datagouv-components/src/config'
import type { Resource } from '~/datagouv-components/src/types/resources'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('copies the JSON file as it is, not as serialized back', async () => {
  // Parsed then serialized, the big number would lose its last digits and 1.0 its decimal.
  const file = '{"id": 12345678901234567890, "ratio": 1.0}'
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(file)))
  const wrapper = mount(JsonPreview, {
    props: { resource: { url: 'https://example.com/file.json', filesize: file.length, extras: {} } as unknown as Resource },
    global: {
      provide: { [configKey as symbol]: { maxJsonPreviewCharSize: 1_000_000 } as PluginConfig },
      stubs: { JsonViewer: true },
    },
  })
  await flushPromises()
  expect(wrapper.getComponent(CopyButton).props('text')).toBe(file)
})
