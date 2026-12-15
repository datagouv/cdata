import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

export type LoadStatus = 'idle' | 'pending' | 'success' | 'error'

// A reload keeps what is on screen; dimming it at once would flicker on the short, debounced ones.
const RELOAD_VEIL_DELAY = 300

export function useReloadVeil(status: Ref<LoadStatus>) {
  const hasRendered = ref(false)
  const veiled = ref(false)
  let veilTimer: ReturnType<typeof setTimeout> | undefined

  watch(status, (value) => {
    clearTimeout(veilTimer)
    veiled.value = false
    // Only a reload keeps what is on screen: after an error or a reset there is nothing left to keep.
    if (value !== 'pending') hasRendered.value = value === 'success'
    if (value === 'pending' && hasRendered.value) {
      veilTimer = setTimeout(() => {
        veiled.value = true
      }, RELOAD_VEIL_DELAY)
    }
  })
  onBeforeUnmount(() => clearTimeout(veilTimer))

  return { hasRendered, veiled }
}
