<template>
  <div>
    <h2
      v-if="form"
      class="text-sm font-bold uppercase mb-5"
    >
      {{ t("Éditer le profil") }}
    </h2>
    <AnimatedLoader v-if="isLoading && !organization" />
    <DescribeOrganizationFrom
      v-if="organization"
      ref="form"
      v-model="organizationForm"
      type="update"
      :submit-label="$t('Sauvegarder')"
      :errors="errors"
      :show-legend="false"
      :show-well="false"
      @submit="updateCurrentOrganization"
    >
      <template #top>
        <PendingReportsBanner
          class="mb-4"
          :subject="{ class: 'Organization', value: organization }"
        />
        <BannerAction
          v-if="organization.permissions.edit && !isOrganizationPresentationPublished(organization.presentation_blocs_published_at)"
          class="mb-4"
          type="primary"
          :title="$t('Personnalisez votre page de présentation')"
        >
          {{ $t('Ajoutez des blocs de texte, des liens ou des images pour présenter votre organisation au public.') }}

          <template #button>
            <BrandedButton
              :href="`${organization.page}/presentation?edit=true`"
              new-tab
            >
              {{ $t('Personnaliser la page') }}
            </BrandedButton>
          </template>
        </BannerAction>
        <BannerAction
          v-if="organization.permissions.restore && organization.deleted"
          class="mb-4"
          type="warning"
          :title="$t(`Restaurer l'organisation`)"
        >
          {{ $t("Sans restauration, l'organisation sera définitivement supprimée dans la nuit.") }}

          <template #button>
            <BrandedButton
              :loading="isLoading"
              @click="restoreOrganization"
            >
              {{ $t('Restaurer') }}
            </BrandedButton>
          </template>
        </BannerAction>
      </template>
      <template #default>
        <BannerAction
          v-if="organization.permissions.delete && !organization.deleted"
          class="mt-4"
          type="danger"
          :title="$t(`Supprimer l'organisation`)"
        >
          {{ t("Cette action est définitive.") }}
          <template #button>
            <AdminDeleteModal
              :title="t('Êtes-vous sûr de vouloir supprimer cette organisation ?')"
              :delete-url="`/api/1/organizations/${organization.id}/`"
              :delete-button-label="t(`Supprimer l'organisation`)"
              :deletable-object="organization"
              object-type="organization"
              :object-title="organization.name"
              @deleted="onOrganizationDeleted"
            >
              <template #button="{ attrs, listeners }">
                <BrandedButton
                  :loading="isLoading"
                  v-bind="attrs"
                  v-on="listeners"
                >
                  {{ t('Supprimer') }}
                </BrandedButton>
              </template>
              <template #default>
                <p class="fr-text--bold">
                  {{ t("Cette action est définitive.") }}
                </p>
                <p>{{ t("Tous les contenus publiés par cette organisation resteront en ligne, aux mêmes URL, mais sous forme anonyme, c'est-à-dire sans être rattachés à un producteur de données.") }}</p>
                <p>{{ t("Si vous souhaitez aussi supprimer les contenus publiées que vous avez publiés, commencez par supprimer les contenus avant de supprimer votre compte.") }}</p>
              </template>
            </AdminDeleteModal>
          </template>
        </BannerAction>
      </template>
    </DescribeOrganizationFrom>
    <template v-if="organization?.permissions.manage_tokens && !organization.deleted">
      <h2 class="uppercase !text-sm !my-5">
        {{ t("Clés d’API de l’organisation") }}
      </h2>
      <PaddedContainer class="!p-5">
        <ApiTokensSection :organization-id="organization.id" />
      </PaddedContainer>
    </template>
  </div>
</template>

<script setup lang="ts">
import { AnimatedLoader, BannerAction, BrandedButton, PaddedContainer, toast } from '@datagouv/components-next'
import ApiTokensSection from '~/components/User/ApiTokensSection.vue'
import type { Organization, Badge } from '@datagouv/components-next'
import DescribeOrganizationFrom from '~/components/Organization/New/Step2DescribeOrganization.vue'
import AdminDeleteModal from '~/components/Admin/AdminDeleteModal.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import { updateOrganization, uploadLogo } from '~/api/organizations'
import { updateBadges } from '~/api/badges'

const props = defineProps<{
  organization: Organization
}>()
const emit = defineEmits<{
  refresh: []
}>()

const { t } = useTranslation()
const { $api } = useNuxtApp()
const isLoading = ref(false)

const form = ref<InstanceType<typeof DescribeOrganizationFrom> | null>(null)

const errors = ref([])
const organizationForm = ref<Organization>({ ...props.organization })
watchEffect(() => {
  organizationForm.value = props.organization
})

function onOrganizationDeleted() {
  if (isMeAdmin()) {
    emit('refresh')
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }
  else {
    reloadNuxtApp({
      path: '/admin/me/profile',
    })
  }
}

async function restoreOrganization() {
  isLoading.value = true
  try {
    await $api(`/api/1/organizations/${props.organization.id}/`, {
      method: 'PUT',
      body: { deleted: null },
    })
    toast.success(t('Organisation restaurée !'))
    emit('refresh')

    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }
  finally {
    isLoading.value = false
  }
}

async function updateCurrentOrganization(logo_file: File | null, newBadges: Array<Badge> | null) {
  isLoading.value = true
  try {
    await updateOrganization(organizationForm.value)
    if (newBadges && props.organization) {
      await updateBadges(props.organization, newBadges, 'organizations')
    }
    if (logo_file && props.organization) {
      await uploadLogo(props.organization.id, logo_file)
    }
    toast.success(t('Organisation mise à jour !'))
    emit('refresh')

    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }
  finally {
    isLoading.value = false
  }
}
</script>
