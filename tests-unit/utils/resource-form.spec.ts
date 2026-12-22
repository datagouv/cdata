import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, ref, toRef, toValue } from 'vue'
import * as formRules from '~/composables/useForm'
import type { ResourceForm } from '~/types/types'
import { useResourceForm } from '~/utils/datasets'

function makeForm(overrides: Partial<ResourceForm> = {}): ResourceForm {
  return {
    filetype: 'file',
    title: 'Comptes 2025',
    type: 'main',
    description: '',
    schema_url: null,
    ...overrides,
  } as unknown as ResourceForm
}

// The server refuses these values once the file is stored: caught here, they no
// longer cost a whole upload.
describe('useResourceForm', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    // Nuxt auto-imports, absent from the node test environment
    for (const [name, value] of Object.entries({ ...formRules, computed, ref, toRef, toValue })) {
      vi.stubGlobal(name, value)
    }
    vi.stubGlobal('useTranslation', () => ({ t: (key: string) => key }))
    vi.stubGlobal('useRuntimeConfig', () => ({ public: {} }))
  })

  it('accepts a form the server accepts', async () => {
    const { validate } = useResourceForm(ref(makeForm()))

    expect(await validate()).toBe(true)
  })

  it.each([
    ['title', { title: 'a'.repeat(351) }],
    ['description', { description: 'a'.repeat(100_001) }],
    ['schema_url', { schema_url: 'schema-voirie' }],
  ] as const)('refuses an invalid %s', async (key, overrides) => {
    const { validate, getFirstError } = useResourceForm(ref(makeForm(overrides as Partial<ResourceForm>)))

    expect(await validate()).toBe(false)
    expect(getFirstError(key)).not.toBeNull()
  })

  it('ignores the schema URL left behind once a registered schema is chosen', async () => {
    const form = makeForm({ schema_url: 'schema-voirie', schema: { name: 'etalab/schema-voirie' } } as Partial<ResourceForm>)
    const { validate } = useResourceForm(ref(form))

    expect(await validate()).toBe(true)
  })
})
