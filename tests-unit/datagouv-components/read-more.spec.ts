// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import BrandedButton from '~/datagouv-components/src/components/BrandedButton.vue'
import MarkdownViewer from '~/datagouv-components/src/components/MarkdownViewer.vue'
import ReadMore from '~/datagouv-components/src/components/ReadMore.vue'

const height = ref(0)
vi.mock('@vueuse/core', async importOriginal => ({
  ...await importOriginal<typeof import('@vueuse/core')>(),
  useElementSize: () => ({ height }),
}))

it('opens the description with the code and keeps it open until the reader closes it', async () => {
  const content = '~~~js\n' + 'line\n'.repeat(50) + '~~~'
  const wrapper = mount(ReadMore, {
    props: { wantedHeight: 500 },
    slots: { default: () => h(MarkdownViewer, { content }) },
  })
  try {
    const description = wrapper.get<HTMLElement>('.overflow-hidden').element
    const toggle = wrapper.get('[data-code-toggle]')
    for (let i = 0; i < 2; i++) {
      await toggle.trigger('click')
      height.value = 1054
      await nextTick()
      expect(description.style.height).toBe('auto')
      expect(wrapper.text()).toContain('Lire moins')

      await toggle.trigger('click')
      height.value = 400
      await nextTick()
      expect(wrapper.text()).not.toContain('Lire moins')
    }

    height.value = 600
    await nextTick()
    expect(wrapper.text()).toContain('Lire moins')
    await wrapper.getComponent(BrandedButton).trigger('click')
    expect(wrapper.text()).toContain('Lire plus')
    await vi.waitFor(() => expect(description.style.height).toBe('500px'))
    await wrapper.getComponent(BrandedButton).trigger('click')
    await vi.waitFor(() => expect(description.style.height).toBe('auto'))
  }
  finally {
    wrapper.unmount()
  }
})
