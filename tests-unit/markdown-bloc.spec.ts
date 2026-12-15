// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { inject } from 'vue'
import MarkdownBloc from '~/components/Pages/MarkdownBloc.vue'

vi.mock('~/components/MarkdownEditor/MarkdownEditor.vue', () => ({ default: {} }))

afterEach(() => {
  vi.unstubAllGlobals()
})

it('prefixes headings and footnotes with the id of each Markdown bloc', () => {
  vi.stubGlobal('inject', inject)
  const content = '## Sources\n\n[Sources](#sources)[^1]\n\n[^1]: Insee'
  for (const id of ['health', 'jobs']) {
    const bloc = mount(MarkdownBloc, {
      props: { edit: false, modelValue: { class: 'MarkdownBloc', id, width: null, content } },
    })
    const heading = `user-content-${id}-sources`
    expect(bloc.get('h2').attributes('id')).toBe(heading)
    expect(bloc.get('[data-heading] a').attributes('href')).toBe(`#${heading}`)
    expect(bloc.get('p a').attributes('href')).toBe(`#${heading}`)
    expect(bloc.get('[data-footnote-ref]').attributes('href')).toBe(`#user-content-${id}-fn-1`)
    bloc.unmount()
  }
})
