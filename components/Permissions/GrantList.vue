<template>
  <ul class="list-none p-0 divide-y divide-gray-200 text-sm">
    <li
      v-for="grant in grants"
      :key="grant.scope + (grant.permission || grant.role)"
      class="flex items-center justify-between gap-2 py-2"
    >
      <div>
        <div class="font-medium">
          {{ grantName(grant) }}
        </div>
        <div
          class="text-xs text-gray-medium break-all"
          :title="grant.scope"
        >
          {{ names[grant.scope] || grant.scope }}
        </div>
        <details
          v-if="grant.role && catalogue"
          class="mt-1 text-xs"
        >
          <summary class="cursor-pointer">
            {{ $t('Droits inclus') }}
          </summary>
          <ul>
            <li
              v-for="action in included(grant.role, grant.scope)"
              :key="action"
            >
              {{ permissionName(action) }}
            </li>
          </ul>
        </details>
      </div>
      <BrandedButton
        v-if="editable"
        type="button"
        color="tertiary"
        size="xs"
        :icon="RiCloseLine"
        :title="$t('Retirer {permission}', { permission: grantName(grant) })"
        icon-only
        @click="$emit('remove', grant)"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import { BrandedButton } from '@datagouv/components-next'
import { RiCloseLine } from '@remixicon/vue'
import type { Grant, PermissionCatalogue } from '~/types/permissions'
import { grantName, permissionName, scopeNames, targets } from '~/utils/permissions'

const props = defineProps<{ grants: Grant[], editable?: boolean, catalogue?: PermissionCatalogue }>()
defineEmits<{ remove: [grant: Grant] }>()
const { $api } = useNuxtApp()
const names = ref<Record<string, string>>({ platform: scopeNames.platform })

function included(role: string, scope: string) {
  const data = props.catalogue
  const [kind] = scope.split(':')
  return data?.roles[role].filter(action => action !== 'discussion:speak_as_organization' && data.scopes[kind].includes(action))
}

watch(() => props.grants, (grants) => {
  for (const { scope } of grants) {
    if (names.value[scope]) continue
    const [kind, id] = scope.split(':')
    const base = kind === 'harvestsource' ? '/api/1/harvest/source/' : targets[kind]
    names.value[scope] = `${scopeNames[kind]} · ${id}`
    $api<{ name?: string, title?: string }>(`${base}${id}/`).then((item) => {
      names.value[scope] = item.title || item.name || names.value[scope]
    }).catch(() => {
      // A transferred or deleted target may no longer be readable. Keep its ID for removal.
    })
  }
}, { immediate: true })
</script>
