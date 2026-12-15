import { buildColumnsFromProfile, useGetProfile } from '@datagouv/components-next'
import type { ColumnDefinition } from '@datagouv/components-next'
import { ref } from 'vue'

// A failed profile means unknown columns, not a resource without columns.
export type ResourceProfile = { status: 'pending' | 'failed' | 'ok', columns: Array<ColumnDefinition> }

export function columnCount(profile: ResourceProfile | undefined): number | 'failed' | null {
  if (profile?.status === 'ok') return profile.columns.length
  return profile?.status === 'failed' ? 'failed' : null
}

export function useResourceProfiles() {
  const getProfile = useGetProfile()
  const profiles = ref<Record<string, ResourceProfile>>({})

  async function load(ids: Array<string>) {
    const toLoad = ids.filter(id => id && !['ok', 'pending'].includes(profiles.value[id]?.status ?? ''))
    await Promise.all(toLoad.map(async (id) => {
      profiles.value[id] = { status: 'pending', columns: [] }
      try {
        profiles.value[id] = { status: 'ok', columns: buildColumnsFromProfile(await getProfile(id)) }
      }
      catch (error) {
        console.error(`Failed to load columns for resource ${id}:`, error)
        profiles.value[id] = { status: 'failed', columns: [] }
      }
    }))
  }

  function columnsOf(id: string): Array<ColumnDefinition> | null {
    const profile = profiles.value[id]
    return profile?.status === 'ok' ? profile.columns : null
  }

  return { profiles, load, columnsOf }
}
