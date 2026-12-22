<template>
  <div>
    <AdminBreadcrumb>
      <BreadcrumbItem>{{ t('Membres') }}</BreadcrumbItem>
    </AdminBreadcrumb>

    <h1 class="font-extrabold text-gray-title text-2xl mb-5">
      {{ t("Membres") }}
    </h1>

    <div
      v-if="currentOrganization && pendingRequests.length"
      class="mb-8"
    >
      <h2 class="text-sm font-bold uppercase mt-5 mb-5">
        {{ t("{n} demandes de rattachement | {n} demande de rattachement | {n} demandes de rattachement", { n: pendingRequests.length }) }}
      </h2>
      <div class="space-y-4 max-w-6xl">
        <AdminMembershipRequest
          v-for="request in pendingRequests"
          :key="request.id"
          :oid="currentOrganization.id"
          :request="request"
          :disable-accept="!organization?.permissions.roles && (request.role === 'admin' || request.user?.id === me.id)"
          :show-actions="true"
          @refresh="refreshAll"
        />
      </div>
    </div>

    <div
      v-if="currentOrganization && pendingInvitations.length"
      class="mb-8"
    >
      <h2 class="text-sm font-bold uppercase mt-5 mb-5">
        {{ t("{n} invitations en attente | {n} invitation en attente | {n} invitations en attente", { n: pendingInvitations.length }) }}
      </h2>
      <div class="space-y-4 max-w-6xl">
        <AdminMembershipRequest
          v-for="invitation in pendingInvitations"
          :key="invitation.id"
          :oid="currentOrganization.id"
          :request="invitation"
          :show-actions="true"
          @refresh="refreshAll"
        />
      </div>
    </div>

    <div
      v-if="organization"
      class="flex flex-wrap gap-x-4 gap-y-2 items-center"
    >
      <div class="flex-1">
        <h2 class="text-sm font-bold uppercase m-0">
          {{ t("{n} membres | {n} membre | {n} membres", { n: organization.members.length }) }}
        </h2>
      </div>
      <div
        v-if="organization.permissions.members"
        class="flex-none"
      >
        <ModalWithButton
          :title="t(`Inviter un membre`)"
          size="xl"
          @open="resetInviteForm"
        >
          <template #button="{ attrs, listeners }">
            <BrandedButton
              size="xs"
              :icon="RiUserAddLine"
              v-bind="attrs"
              v-on="listeners"
            >
              {{ t("Inviter un membre") }}
            </BrandedButton>
          </template>

          <template #default="{ close }">
            <form
              :id="inviteFormId"
              @submit.prevent="submitInvitation(close)"
            >
              <div class="space-y-4">
                <SearchableSelect
                  v-model="inviteForm.user"
                  :label="$t('Utilisateur')"
                  :placeholder="$t('Rechercher un utilisateur')"
                  :hint-text="$t(`Laissez vide si vous souhaitez inviter par email`)"
                  :display-value="(user) => `${user.first_name} ${user.last_name}`"
                  :suggest="suggestUser"
                  :multiple="false"
                  :disabled="!!inviteForm.email"
                  :has-error="!!getFirstError('user')"
                  :error-text="getFirstError('user')"
                  @update:model-value="touch('user')"
                >
                  <template #option="{ option: user }">
                    <div class="flex items-center space-x-2">
                      <img
                        class="rounded-full border border-gray-default size-5"
                        :src="getUserAvatar(user, 24)"
                        loading="lazy"
                        alt=""
                        data-testid="user-avatar"
                      >
                      <span>{{ user.first_name }} {{ user.last_name }}
                        <small
                          v-if="user.email"
                          class="text-gray-medium"
                        >({{ user.email }})</small>
                      </span>
                    </div>
                  </template>
                </SearchableSelect>

                <p class="text-center text-gray-medium text-sm">
                  {{ t('ou') }}
                </p>

                <InputGroup
                  v-model="inviteForm.email"
                  :label="$t('Email')"
                  :hint-text="$t(`Inviter une personne par email (même si elle n'a pas encore de compte)`)"
                  type="email"
                  :disabled="!!inviteForm.user"
                  :has-error="!!getFirstError('email')"
                  :error-text="getFirstError('email')"
                  @change="touch('email')"
                />

                <RadioButtons
                  v-if="roles && roles.length > 0"
                  v-model="inviteForm.role"
                  :label="t('Rôle')"
                  :options="rolesOptions"
                  stacked
                />

                <InputGroup
                  v-model="inviteForm.comment"
                  :label="$t('Message (optionnel)')"
                  :hint-text="$t(`Ce message sera inclus dans l'email d'invitation`)"
                />
              </div>

              <DatasetAssignmentSelector
                v-if="inviteForm.role === 'partial_editor' && currentOrganization"
                v-model="inviteSelectedDatasetIds"
                :organization-id="currentOrganization.id"
              />
            </form>
          </template>

          <template #footer="{ close }">
            <div class="space-x-4">
              <BrandedButton
                color="secondary"
                size="xs"
                :disabled="loading"
                @click="close"
              >
                {{ t("Annuler") }}
              </BrandedButton>
              <BrandedButton
                color="primary"
                size="xs"
                type="submit"
                :form="inviteFormId"
                :disabled="loading || !canSubmitInvitation"
              >
                {{ t("Envoyer l'invitation") }}
              </BrandedButton>
            </div>
          </template>
        </ModalWithButton>
      </div>
    </div>

    <LoadingBlock
      v-slot="{ data: org }"
      :status
      :data="organization"
    >
      <AdminTable
        v-if="org.members.length > 0"
      >
        <thead>
          <tr>
            <AdminTableTh scope="col">
              {{ t("Membres") }}
            </AdminTableTh>
            <AdminTableTh
              scope="col"
              class="w-36"
            >
              {{ t("Statut") }}
            </AdminTableTh>
            <AdminTableTh
              scope="col"
              class="w-28"
            >
              {{ t("Membre depuis") }}
            </AdminTableTh>
            <AdminTableTh
              scope="col"
              class="w-40"
            >
              {{ t("Dernière connexion") }}
            </AdminTableTh>
            <AdminTableTh
              scope="col"
              class="w-0"
            >
              {{ t("Actions") }}
            </AdminTableTh>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="member in org.members"
            :key="member.user.id"
          >
            <td>
              <p v-if="isMeAdmin()">
                <CdataLink
                  :to="`/admin/users/${member.user.id}/profile`"
                  class="fr-text--bold fr-m-0"
                >
                  {{ member.user.first_name }} {{ member.user.last_name }}
                </CdataLink>
              </p>
              <p
                v-else
                class="fr-text--bold fr-m-0"
              >
                {{ member.user.first_name }} {{ member.user.last_name }}
              </p>
              <AdminEmail :user="member.user" />
            </td>
            <td>
              <MemberRoleBadge
                :role="member.role"
                :label="member.label"
              />
            </td>
            <td><FormattedDate :date="member.since" /></td>
            <td>
              <FormattedDate
                v-if="member.user.last_login_at"
                :date="member.user.last_login_at"
                format="from-now"
              />
              <span v-else>{{ t("Aucune connexion") }}</span>
            </td>
            <td>
              <div class="flex items-center">
                <BrandedButton
                  :href="member.user.page"
                  color="tertiary"
                  :icon="RiEyeLine"
                  size="xs"
                  icon-only
                  :title="$t('Voir la page publique')"
                />
                <GrantsModal
                  v-if="org.permissions.roles"
                  :organization-id="org.id"
                  :user="member.user"
                />
                <ModalWithButton
                  v-if="org.permissions.roles || (org.permissions.members && member.role !== 'admin')"
                  :title="$t('Modifier le membre')"
                  size="xl"
                  @open="openEditModal(member)"
                >
                  <template #button="{ attrs, listeners }">
                    <BrandedButton
                      color="tertiary"
                      :icon="RiPencilLine"
                      icon-only
                      size="xs"
                      :title="t('Modifier')"
                      v-bind="attrs"
                      v-on="listeners"
                    />
                  </template>

                  <template #default="{ close }">
                    <div class="fr-grid-row fr-grid-row--middle fr-mb-2w">
                      <Avatar
                        class="fr-mr-1v"
                        :user="member.user"
                        :rounded="true"
                        :size="24"
                      />
                      <p class="fr-text--bold fr-m-0 fr-mr-1v">
                        {{ member.user.first_name }} {{ member.user.last_name }}
                      </p>
                      <p
                        v-if="member.user.email"
                        class="px-1 rounded-2 monospace text-sm text-gray-medium bg-gray-lower m-0"
                      >
                        {{ member.user.email }}
                      </p>
                    </div>
                    <form
                      v-if="org.permissions.roles"
                      :id="editFormId"
                      @submit.prevent="updateRole(member, close)"
                    >
                      <RadioButtons
                        v-if="roles && roles.length > 0"
                        v-model="newRole"
                        :label="t('Rôle du membre')"
                        :options="rolesOptions"
                        stacked
                      />
                      <DatasetAssignmentSelector
                        v-if="newRole === 'partial_editor' && currentOrganization && editAssignmentsLoaded"
                        v-model="editSelectedDatasetIds"
                        :organization-id="currentOrganization.id"
                      />
                    </form>
                  </template>

                  <template #footer="{ close }">
                    <div class="space-y-4 w-full">
                      <div class="space-x-4">
                        <BrandedButton
                          color="secondary"
                          size="xs"
                          :disabled="loading"
                          @click="close"
                        >
                          {{ t("Annuler") }}
                        </BrandedButton>
                        <BrandedButton
                          v-if="org.permissions.roles"
                          color="primary"
                          size="xs"
                          type="submit"
                          :form="editFormId"
                          :disabled="loading"
                        >
                          {{ t("Valider | Valider le changement | Valider les {n} changements", { n: assignmentChangesCount }) }}
                        </BrandedButton>
                      </div>
                      <BannerAction
                        v-if="org.permissions.members"
                        type="danger"
                        :title="$t(`Retirer le membre de l'organisation`)"
                      >
                        {{ t("Cette action est définitive.") }}
                        <template #button>
                          <BrandedButton
                            :loading
                            @click="removeMemberFromOrganization(member, close)"
                          >
                            {{ t('Retirer le membre') }}
                          </BrandedButton>
                        </template>
                      </BannerAction>
                    </div>
                  </template>
                </ModalWithButton>
              </div>
            </td>
          </tr>
        </tbody>
      </AdminTable>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import { Avatar, BannerAction, BrandedButton, FormattedDate, LoadingBlock, SearchableSelect, useGetUserAvatar, type Member, type MemberRole, type Organization } from '@datagouv/components-next'
import { computed, ref } from 'vue'
import { RiEyeLine, RiPencilLine, RiUserAddLine } from '@remixicon/vue'
import type { Assignment, PendingMembershipRequest, UserSuggest } from '~/types/types'
import { updateDatasetAssignments } from '~/api/organizations'
import AdminTable from '~/components/AdminTable/Table/AdminTable.vue'
import AdminTableTh from '~/components/AdminTable/Table/AdminTableTh.vue'
import ModalWithButton from '~/components/Modal/ModalWithButton.vue'
import InputGroup from '~/components/InputGroup/InputGroup.vue'
import AdminMembershipRequest from '~/components/AdminMembershipRequest/AdminMembershipRequest.vue'
import AdminBreadcrumb from '~/components/Breadcrumbs/AdminBreadcrumb.vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import MemberRoleBadge from '~/components/Organization/MemberRoleBadge.vue'
import GrantsModal from '~/components/Permissions/GrantsModal.vue'
import { useNotifications } from '~/composables/useNotifications.client'
import { email, required } from '~/composables/useForm'

const config = useRuntimeConfig()
const { t } = useTranslation()
const { $api } = useNuxtApp()
const getUserAvatar = useGetUserAvatar()

const { currentOrganization } = useCurrentOwned()
const me = useMe()

const url = computed(() => {
  if (!currentOrganization.value) {
    throw 'Cannot load this component outside organization URL.'
  }
  const url = new URL(`/api/1/organizations/${currentOrganization.value.id}`, config.public.apiBase)
  return url.toString()
})

const { refreshNotifications } = useNotifications()
const { data: organization, status, refresh } = await useAPI<Organization>(url, { showErrorPage: true })
const { data: membershipRequests, refresh: refreshMembershipRequests } = await useAPI<Array<PendingMembershipRequest>>(() => `${url.value}/membership/`, {
  query: { status: 'pending' },
  // The API answers a 403 to whoever cannot manage the members.
  enabled: () => Boolean(organization.value?.permissions.members),
})

const pendingRequests = computed(() => {
  if (!membershipRequests.value) return []
  return membershipRequests.value.filter(r => r.kind !== 'invitation')
})

const pendingInvitations = computed(() => {
  if (!membershipRequests.value) return []
  return membershipRequests.value.filter(r => r.kind === 'invitation')
})

const refreshAll = async () => {
  await Promise.all([refresh(), refreshNotifications(), refreshMembershipRequests()])
}

const newRole = ref<MemberRole | null>(null)
const { data: roles } = await useOrganizationRoles()
const rolesOptions = computed(() => {
  if (!roles.value) return []

  return roles.value.filter(role => role.id !== 'admin' || organization.value?.permissions.roles).map(role => ({
    label: role.label,
    description: role.description,
    value: role.id,
  }))
})
const loading = ref(false)

const editSelectedDatasetIds = ref<Set<string>>(new Set())
const initialSubjects = ref<Array<Assignment['subject']>>([])
const editInitialDatasetIds = computed(() => new Set(initialSubjects.value
  .filter(subject => subject.class === 'Dataset')
  .map(subject => subject.id)))
// The selector picks its opening tab from the selection it starts with: it must not be
// mounted before the member's current assignments are known.
const editAssignmentsLoaded = ref(false)

const openEditModal = async (member: Member) => {
  newRole.value = member.role
  editSelectedDatasetIds.value = new Set()
  initialSubjects.value = []
  editAssignmentsLoaded.value = false

  if (organization.value?.permissions.roles && member.role === 'partial_editor' && currentOrganization.value) {
    const assignments = await $api<Array<Assignment>>(`/api/1/organizations/${currentOrganization.value.id}/assignments/`)
    initialSubjects.value = assignments.filter(a => a.user.id === member.user.id).map(a => a.subject)
    editSelectedDatasetIds.value = new Set(editInitialDatasetIds.value)
  }
  editAssignmentsLoaded.value = true
}

const removeMemberFromOrganization = async (member: Member, close: () => void) => {
  try {
    loading.value = true
    await $api(`/api/1/organizations/${currentOrganization.value!.id}/member/${member.user.id}`, { method: 'DELETE' })
    await refresh()
    close()
  }
  finally {
    loading.value = false
  }
}

// The API clears assignments when a member stops being a partial editor.
const assignmentChangesCount = computed(() => {
  if (newRole.value !== 'partial_editor') return 0
  const added = [...editSelectedDatasetIds.value].filter(id => !editInitialDatasetIds.value.has(id))
  const removed = [...editInitialDatasetIds.value].filter(id => !editSelectedDatasetIds.value.has(id))
  return added.length + removed.length
})

const updateRole = async (member: Member, close: () => void) => {
  const roleChanged = member.role !== newRole.value
  const isPartialEditor = newRole.value === 'partial_editor'
  const assignmentsChanged = assignmentChangesCount.value > 0

  if (!roleChanged && !assignmentsChanged) {
    close()
    return
  }

  try {
    loading.value = true
    if (roleChanged) {
      await $api(`/api/1/organizations/${currentOrganization.value!.id}/member/${member.user.id}`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole.value }),
      })
    }
    if (isPartialEditor && assignmentsChanged) {
      await updateDatasetAssignments(currentOrganization.value!.id, member.user.id, initialSubjects.value, editSelectedDatasetIds.value)
    }
    await refresh()
    close()
  }
  finally {
    loading.value = false
  }
}

const suggestUser = async (query: string): Promise<Array<UserSuggest>> => {
  return await $api<Array<UserSuggest>>('/api/1/users/suggest/', {
    query: {
      q: query,
      size: 5,
    },
  })
}

type InviteFormData = {
  role: MemberRole | null
  user: UserSuggest | null
  email: string
  comment: string
}

const isUserAlreadyInvitedOrMember = (user: UserSuggest | null): string | null => {
  if (!user) return null
  if (organization.value?.members.some(m => m.user.id === user.id)) {
    return t('Cet utilisateur est déjà membre de l\'organisation')
  }
  if (pendingInvitations.value.some(i => i.user?.id === user.id)) {
    return t('Cet utilisateur a déjà été invité')
  }
  // Inviting someone who already applied would let them join through the invitation
  // while their request stays pending, and accepting it afterwards answers a 409.
  if (pendingRequests.value.some(r => r.user?.id === user.id)) {
    return t('Cet utilisateur a déjà demandé à rejoindre l\'organisation')
  }
  return null
}

const isEmailAlreadyInvited = (emailValue: string): string | null => {
  if (!emailValue) return null
  if (pendingInvitations.value.some(i => i.email?.toLowerCase() === emailValue.toLowerCase())) {
    return t('Cette adresse email a déjà été invitée')
  }
  if (organization.value?.members.some(m => m.user.email?.toLowerCase() === emailValue.toLowerCase())) {
    return t('Un membre avec cette adresse email existe déjà')
  }
  if (pendingRequests.value.some(r => r.user?.email?.toLowerCase() === emailValue.toLowerCase())) {
    return t('Cet utilisateur a déjà demandé à rejoindre l\'organisation')
  }
  return null
}

const editFormId = useId()
const inviteFormId = useId()
const { form: inviteForm, getFirstError, validate, removeErrorsAndWarnings, touch } = useForm<InviteFormData>({
  role: null,
  user: null,
  email: '',
  comment: '',
}, {
  role: [required(t('Le rôle est requis'))],
  user: [value => isUserAlreadyInvitedOrMember(value)],
  email: [email(), value => isEmailAlreadyInvited(value)],
})

const inviteSelectedDatasetIds = ref<Set<string>>(new Set())

watch(() => inviteForm.value.role, () => {
  inviteSelectedDatasetIds.value = new Set()
})

const resetInviteForm = () => {
  inviteForm.value = {
    role: null,
    user: null,
    email: '',
    comment: '',
  }
  inviteSelectedDatasetIds.value = new Set()
  removeErrorsAndWarnings()
}

const canSubmitInvitation = computed(() => {
  if (!inviteForm.value.role) return false
  if (!inviteForm.value.user && !inviteForm.value.email) return false
  if (getFirstError('user') || getFirstError('email')) return false
  return true
})

const submitInvitation = async (close: () => void) => {
  const isValid = await validate()
  if (!isValid) return
  if (!canSubmitInvitation.value) return

  try {
    loading.value = true
    await $api(`/api/1/organizations/${currentOrganization.value?.id}/member/`, {
      method: 'POST',
      body: JSON.stringify({
        user: inviteForm.value.user?.id || undefined,
        email: inviteForm.value.email || undefined,
        role: inviteForm.value.role,
        comment: inviteForm.value.comment || undefined,
        assignments: inviteForm.value.role === 'partial_editor'
          ? [...inviteSelectedDatasetIds.value].map(id => ({ class: 'Dataset', id }))
          : undefined,
      }),
    })
    await refreshAll()
    resetInviteForm()
    close()
  }
  finally {
    loading.value = false
  }
}
</script>
