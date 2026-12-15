// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import MarkdownViewer from '~/datagouv-components/src/components/MarkdownViewer.vue'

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
