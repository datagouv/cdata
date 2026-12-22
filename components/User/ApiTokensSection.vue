<template>
  <div>
    <p
      v-if="error"
      role="alert"
    >
      {{ $t('Impossible de charger les clés d’API.') }}
    </p>
    <div
      v-else-if="!tokens?.length"
      class="text-sm text-gray-500 mb-4"
    >
      {{ $t("Aucun token API. Créez-en un pour accéder à l'API.") }}
    </div>

    <div
      v-for="token in tokens"
      :key="token.id"
      data-testid="api-token"
      class="flex items-center justify-between gap-4 py-3 border-b border-gray-200 last:border-b-0"
    >
      <div class="min-w-0">
        <div class="flex items-center gap-2 text-sm">
          <div class="truncate">
            <span class="font-medium">{{ token.name || `${token.token_prefix}…` }}</span>
            <span
              v-if="token.name"
              class="text-gray-400 ml-1"
            >{{ token.token_prefix }}…</span>
          </div>
          <Badge
            v-if="token.scopes.includes('sysadmin')"
            tone="warning"
            size="xs"
          >
            {{ $t('Sysadmin') }}
          </Badge>
        </div>
        <div class="text-xs text-gray-500">
          <TranslationT keypath="Créé {date}">
            <template #date>
              <FormattedDate
                :date="token.created_at"
                format="relative"
              />
            </template>
          </TranslationT>
          <template v-if="token.last_used_at">
            ·
            <TranslationT keypath="Utilisé {date}">
              <template #date>
                <FormattedDate
                  :date="token.last_used_at"
                  format="relative"
                />
              </template>
            </TranslationT>
          </template>
          <span v-else> · {{ $t('Jamais utilisé') }}</span>
          <template v-if="token.expires_at">
            ·
            <TranslationT keypath="Expire le {date}">
              <template #date>
                <FormattedDate :date="token.expires_at" />
              </template>
            </TranslationT>
          </template>
          <template v-if="token.user_agents.length === 1">
            · {{ token.user_agents[0] }}
          </template>
          <template v-else-if="token.user_agents.length > 1">
            ·
            <button
              class="underline hover:text-gray-700"
              type="button"
              @click="userAgentsModalList = token.user_agents"
            >
              {{ $t('{n} user agents', { n: token.user_agents.length }) }}
            </button>
          </template>
        </div>
        <details
          v-if="token.restricted"
          class="mt-1 text-sm"
          @toggle="toggleDetails(token.id, $event)"
        >
          <summary class="cursor-pointer">
            {{ t('{n} droit | {n} droits', { n: token.grants.length }) }}
          </summary>
          <GrantList
            v-if="expanded.has(token.id)"
            :grants="token.grants"
          />
        </details>
      </div>
      <BrandedButton
        color="danger"
        size="xs"
        :icon="RiDeleteBin6Line"
        :disabled="revoking"
        :title="t('Révoquer ce token')"
        icon-only
        @click="tokenToRevoke = token"
      />
    </div>

    <div class="mt-4">
      <CreateApiTokenModal
        :endpoint
        :owner
        :organization-id
        @created="refresh()"
      />
    </div>

    <Modal
      :opened="!!tokenToRevoke"
      :title="$t('Révoquer ce token ?')"
      size="lg"
      @close="tokenToRevoke = null"
    >
      {{ $t('Le token {name} sera définitivement révoqué. Les applications qui l\'utilisent ne pourront plus accéder à l\'API.', { name: tokenToRevoke?.name || `${tokenToRevoke?.token_prefix}…` }) }}
      <template #footer>
        <div class="w-full flex justify-end gap-2">
          <BrandedButton
            color="secondary"
            :disabled="revoking"
            @click="tokenToRevoke = null"
          >
            {{ $t('Annuler') }}
          </BrandedButton>
          <BrandedButton
            color="danger"
            :icon="RiDeleteBin6Line"
            :loading="revoking"
            @click="revokeToken(tokenToRevoke!)"
          >
            {{ $t('Révoquer') }}
          </BrandedButton>
        </div>
      </template>
    </Modal>

    <Modal
      :opened="!!userAgentsModalList"
      :title="$t('User agents')"
      size="lg"
      @close="userAgentsModalList = null"
    >
      <ul class="list-disc pl-5 space-y-1">
        <li
          v-for="(ua, i) in userAgentsModalList"
          :key="i"
          class="text-sm break-all"
        >
          {{ ua }}
        </li>
      </ul>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { Badge, BrandedButton, FormattedDate, toast, TranslationT } from '@datagouv/components-next'
import { RiDeleteBin6Line } from '@remixicon/vue'
import type { ApiToken } from '~/types/api-tokens'
import CreateApiTokenModal from './CreateApiTokenModal.vue'
import Modal from '~/components/Modal/Modal.vue'
import GrantList from '~/components/Permissions/GrantList.vue'

const props = defineProps<{ organizationId?: string, platform?: boolean }>()
const owner = props.organizationId ? 'organization' : props.platform ? 'platform' : 'personal'
const endpoint = props.organizationId
  ? `/api/1/api_tokens/organizations/${props.organizationId}/`
  : props.platform ? '/api/1/api_tokens/platform/' : '/api/1/me/api_tokens/'

const { t } = useTranslation()
const { $api } = useNuxtApp()

const { data: tokens, error, refresh } = await useAPI<ApiToken[]>(endpoint)
const expanded = ref(new Set<string>())

function toggleDetails(id: string, event: Event) {
  if ((event.target as HTMLDetailsElement).open) expanded.value.add(id)
  else expanded.value.delete(id)
}
const revoking = ref(false)
const tokenToRevoke = ref<ApiToken | null>(null)
const userAgentsModalList = ref<string[] | null>(null)

async function revokeToken(token: ApiToken) {
  revoking.value = true
  try {
    await $api(`${endpoint}${token.id}/`, {
      method: 'DELETE',
    })
    toast.success(t('Token révoqué.'))
    tokenToRevoke.value = null
    await refresh()
  }
  catch {
    toast.error(t('Impossible de révoquer le token.'))
  }
  finally {
    revoking.value = false
  }
}
</script>
