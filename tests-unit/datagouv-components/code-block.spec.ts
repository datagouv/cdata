// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import CodeBlock from '~/datagouv-components/src/components/CodeBlock.vue'
import CopyButton from '~/datagouv-components/src/components/CopyButton.vue'

it('highlights HTML as text and copies the original embed code', async () => {
  const code = '<iframe src="/embed?a=1&b=2"></iframe>\n'
  const block = mount(CodeBlock, { props: { code, language: 'HTML', label: 'Copy', copiedLabel: 'Copied' } })
  expect(block.get('code').element.textContent).toBe(code)
  expect(block.find('iframe').exists()).toBe(false)
  expect(block.get('.hljs-name').text()).toBe('iframe')
  expect(block.getComponent(CopyButton).props('text')).toBe(code)

  await block.setProps({ language: 'unknown', code: 'a < b' })
  expect(block.get('code').text()).toBe('a < b')
  expect(block.find('code span').exists()).toBe(false)
  block.unmount()
})

it('shows a live preview in place of the text, and still copies the code', () => {
  const code = '{"a": 1}'
  const block = mount(CodeBlock, {
    props: { code, language: 'JSON', label: 'Copy', copiedLabel: 'Copied' },
    slots: { default: '<div class="tree">a: 1</div>' },
  })
  expect(block.find('pre').exists()).toBe(false)
  expect(block.get('.tree').text()).toBe('a: 1')
  expect(block.getComponent(CopyButton).props('text')).toBe(code)
  block.unmount()
})
