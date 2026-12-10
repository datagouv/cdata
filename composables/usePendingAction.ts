// The actions of a page that write the same object, run one at a time: the running one shows
// its spinner (`pendingAction`), the others are disabled (`isBusy`) and do not start
// meanwhile, since each request sends the object as the page last loaded it.
export function usePendingAction<Action extends string>() {
  const pendingAction = ref<Action | null>(null)
  const isBusy = computed(() => pendingAction.value !== null)

  async function run(action: Action, fn: () => Promise<void>) {
    if (pendingAction.value) return
    pendingAction.value = action
    try {
      await fn()
    }
    finally {
      pendingAction.value = null
    }
  }

  return { pendingAction, isBusy, run }
}
