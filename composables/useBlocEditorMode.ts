export function useBlocEditorMode() {
  const route = useRoute()
  const router = useRouter()
  const isEditing = computed(() => route.query.edit === 'true')
  const mode = computed({
    get: () => (isEditing.value ? 'edit' : 'preview'),
    set: (value: string) => {
      router.push({ query: { ...route.query, edit: value === 'edit' ? 'true' : undefined } })
    },
  })

  return { isEditing, mode }
}
