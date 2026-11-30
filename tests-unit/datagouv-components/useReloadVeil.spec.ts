// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useReloadVeil, type LoadStatus } from '~/datagouv-components/src/composables/useReloadVeil'

function mountVeil() {
  const status = ref<LoadStatus>('idle')
  let veil!: ReturnType<typeof useReloadVeil>
  mount(defineComponent({
    setup() {
      veil = useReloadVeil(status)
      return () => null
    },
  }))
  return { status, veil }
}

async function setStatus(status: { value: LoadStatus }, value: LoadStatus) {
  status.value = value
  await nextTick()
}

describe('useReloadVeil', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('veils a slow reload of what was rendered', async () => {
    const { status, veil } = mountVeil()
    await setStatus(status, 'pending')
    await setStatus(status, 'success')
    await setStatus(status, 'pending')
    await vi.advanceTimersByTimeAsync(300)
    expect(veil.hasRendered.value).toBe(true)
    expect(veil.veiled.value).toBe(true)
  })

  it('treats a retry after an error as a first load, without veil', async () => {
    const { status, veil } = mountVeil()
    await setStatus(status, 'success')
    await setStatus(status, 'error')
    expect(veil.hasRendered.value).toBe(false)
    await setStatus(status, 'pending')
    await vi.advanceTimersByTimeAsync(300)
    expect(veil.veiled.value).toBe(false)
  })

  it('forgets what was rendered once reset to idle', async () => {
    const { status, veil } = mountVeil()
    await setStatus(status, 'success')
    await setStatus(status, 'idle')
    expect(veil.hasRendered.value).toBe(false)
  })
})
