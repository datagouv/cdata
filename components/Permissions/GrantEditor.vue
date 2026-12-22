<template>
  <div class="space-y-4">
    <GrantList
      v-if="grants.length"
      :grants
      :catalogue
      editable
      @remove="grant => grants = grants.filter(item => item !== grant)"
    />
    <div
      v-if="error"
      role="alert"
    >
      {{ $t('Impossible de charger les permissions.') }}
    </div>
    <template v-else-if="catalogue">
      <label class="fr-label">
        {{ $t('Périmètre') }}
        <select
          v-model="kind"
          class="fr-select"
        >
          <option
            v-for="type in kinds"
            :key="type"
            :value="type"
          >
            {{ type === 'organization' && organizationId ? $t('Toute cette organisation') : scopeNames[type] }}
          </option>
        </select>
      </label>
      <SearchableSelect
        v-if="needsTarget"
        :key="kind"
        v-model="target"
        :multiple="false"
        :label="scopeNames[kind]"
        :placeholder="kind === 'contactpoint' && !organizationId ? $t('Identifiant du contact') : $t('Rechercher par nom ou identifiant')"
        :display-value="item => item.title || item.name || item.id"
        :suggest
      />
      <template v-if="scope">
        <SearchableSelect
          :key="scope + grants.length"
          :multiple="false"
          :loading
          :label="$t('Ajouter un droit')"
          :placeholder="roles.length ? $t('Rechercher un rôle ou une action') : $t('Rechercher une action')"
          :options="options"
          :display-value="option => option.label"
          @update:model-value="option => option && add(option.id)"
        />
        <p
          v-if="lookupError"
          role="alert"
          class="text-sm"
        >
          {{ $t('Impossible de vérifier les droits sur ce périmètre.') }}
        </p>
        <p
          v-else-if="owner === 'personal' && !loading && !available.length"
          class="text-sm"
        >
          {{ $t('Aucun droit disponible sur ce périmètre.') }}
        </p>
        <details
          v-if="userId && !organizationId && effective"
          class="text-sm"
        >
          <summary class="cursor-pointer">
            {{ $t('Droits actuels sur ce périmètre') }}
          </summary>
          <ul v-if="effective.length">
            <li
              v-for="action in effective"
              :key="action"
            >
              {{ permissionName(action) }}
            </li>
          </ul>
          <p v-else>
            {{ $t('Aucun droit.') }}
          </p>
        </details>
      </template>
    </template>
    <AnimatedLoader v-else />
  </div>
</template>

<script setup lang="ts">
import { AnimatedLoader, SearchableSelect } from '@datagouv/components-next'
import type { Grant, PermissionCatalogue, TokenOwner } from '~/types/permissions'
import { grantName, permissionName, scopeNames, targets } from '~/utils/permissions'
import GrantList from './GrantList.vue'

type Target = { id: string, title?: string, name?: string }
const props = defineProps<{ organizationId?: string, userId?: string, owner?: TokenOwner }>()
const grants = defineModel<Grant[]>({ required: true })
const { $api } = useNuxtApp()
const me = useMe()
const { data: catalogue, error } = await useAPI<PermissionCatalogue>('/api/1/permissions/')
const kind = ref(props.organizationId || props.owner === 'personal' ? 'organization' : 'platform')
const target = ref<Target | null>(null)
watch(kind, () => {
  target.value = null
}, { flush: 'sync' })
const needsTarget = computed(() => kind.value !== 'platform' && !(props.organizationId && kind.value === 'organization'))
const scope = computed(() => {
  if (kind.value === 'platform') return 'platform'
  const id = needsTarget.value ? target.value?.id : props.organizationId
  return id ? `${kind.value}:${id}` : ''
})
const kinds = computed(() => {
  if (!catalogue.value) return []
  return (props.owner ? catalogue.value.key_scopes : Object.keys(catalogue.value.scopes))
    .filter(type => !(type === 'platform' && props.organizationId))
})
async function suggest(q: string): Promise<Target[]> {
  lookupError.value = false
  if (kind.value === 'organization' && props.owner === 'personal' && !isMeAdmin()) {
    const matches = me.value.organizations.filter(org => org.name.toLowerCase().includes(q.toLowerCase()) || org.id === q)
    if (matches.length || !q) return matches
  }
  try {
    return await searchTargets(q)
  }
  catch {
    lookupError.value = true
    return []
  }
}

async function searchTargets(q: string): Promise<Target[]> {
  const base = targets[kind.value]
  if (/^[a-f\d]{24}$/i.test(q)) {
    const url = kind.value === 'harvestsource' ? '/api/1/harvest/source/' : base
    return [await $api<Target>(`${url}${q}/`)]
  }
  if (kind.value === 'contactpoint') {
    if (!props.organizationId) return []
    return $api<Target[]>(`/api/1/organizations/${props.organizationId}/contacts/suggest/`, { query: { q } })
  }
  const response = await $api<{ data: Target[] }>(base, { query: { q, organization: props.organizationId, page_size: 10 } })
  return response.data
}

const effective = ref<string[] | null>(null)
const loading = ref(false)
const lookupError = ref(false)
watch(scope, async (value, _, onCleanup) => {
  effective.value = null
  lookupError.value = false
  loading.value = false
  if (!value || props.organizationId || (!props.userId && props.owner !== 'personal')) return
  let stale = false
  onCleanup(() => {
    stale = true
  })
  loading.value = true
  try {
    const result = await $api<{ permissions: string[] }>(`/api/1/permissions/users/${props.userId || me.value.id}/effective/`, { query: { scope: value } })
    if (!stale) effective.value = result.permissions
  }
  catch {
    if (!stale) lookupError.value = true
  }
  finally {
    if (!stale) loading.value = false
  }
}, { immediate: true })

const selected = computed(() => grants.value.filter(grant => grant.scope === scope.value))
const available = computed(() => {
  const data = catalogue.value
  if (!data) return []
  return data.scopes[kind.value].filter(action =>
    (!props.owner || data.key_permissions.includes(action))
    && (props.owner !== 'personal' || effective.value?.includes(action))
    && (props.organizationId ? data.member_permissions.includes(action) : action !== 'discussion:speak_as_organization')
    && !selected.value.some(grant => grant.permission === action))
})
const roles = computed(() => props.owner || props.organizationId
  ? []
  : Object.keys(catalogue.value?.roles || {})
      .filter(role => (role !== 'moderator' || kind.value === 'platform') && !selected.value.some(grant => grant.role === role)))

const options = computed(() => [
  ...roles.value.map(id => ({ id, label: grantName({ role: id, scope: scope.value }) })),
  ...available.value.map(id => ({ id, label: permissionName(id) })),
])

function add(value: string) {
  const grant = roles.value.includes(value) ? { scope: scope.value, role: value } : { scope: scope.value, permission: value }
  grants.value = [...grants.value, grant]
}
</script>
