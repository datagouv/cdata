// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import MarkdownViewer from '~/datagouv-components/src/components/MarkdownViewer.vue'

it('copies preformatted text without a code element', async () => {
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  const viewer = mount(MarkdownViewer, { props: { content: '<pre>print(123)</pre>' } })
  try {
    await nextTick()
    await viewer.get('[data-copy] button').trigger('click')
    expect(writeText).toHaveBeenCalledWith('print(123)')
  }
  finally {
    writeText.mockRestore()
    viewer.unmount()
  }
})

it('counts lines outside the code element when collapsing a preformatted block', () => {
  const content = `<pre>${'line\n'.repeat(20)}<code>last</code></pre>`
  const viewer = mount(MarkdownViewer, { props: { content } })
  try {
    expect(viewer.get('[data-code-toggle]').text()).toContain('21')
  }
  finally {
    viewer.unmount()
  }
})

it('waits for streaming to finish before adding heading links and code controls', async () => {
  const content = '# Title\n\n```\n' + 'line\n'.repeat(21) + '```'
  const viewer = mount(MarkdownViewer, { props: { content, generated: true, streaming: true } })
  try {
    expect(viewer.get('pre').text()).toContain('line')
    expect(viewer.find('[data-heading], [data-copy], [data-collapsed]').exists()).toBe(false)

    await viewer.setProps({ streaming: false })
    expect(viewer.find('[data-heading] a').exists()).toBe(true)
    expect(viewer.find('[data-copy] button').exists()).toBe(true)
    expect(viewer.find('[data-collapsed] [data-code-toggle]').exists()).toBe(true)
  }
  finally {
    viewer.unmount()
  }
})
