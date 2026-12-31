<template>
  <LoadingBlock
    :status
    :data="dataservice"
  >
    <DescribeDataservice
      v-if="dataservice && dataserviceForm"
      v-model="dataserviceForm"
      type="update"
      :can-edit="dataservice.permissions.edit"
      :busy="isBusy"
      @feature="feature"
      @submit="save"
    >
      <template #aside>
        <!-- Read again once saved: editing by hand makes a member follow it. -->
        <SubjectNotifications
          :key="dataservice.metadata_modified_at"
          :scope="{ class: 'Dataservice', id: dataservice.id }"
        />
      </template>
      <template #top>
        <PendingReportsBanner
          class="mb-4"
          :subject="{ class: 'Dataservice', value: dataservice }"
        />
        <SimpleBanner
          v-if="!dataservice.permissions.edit"
          class="mb-4"
          type="neutral"
        >
          <template v-if="dataservice.organization">
            {{ $t('Vous êtes en lecture seule.') }} {{ $t("Demandez à un administrateur de l'organisation {org} de vous donner accès à cette API.", { org: dataservice.organization.name }) }}
          </template>
          <template v-else>
            {{ $t("Vous n'avez pas la permission de modifier cette API.") }}
          </template>
        </SimpleBanner>
        <BannerAction
          v-if="dataservice.permissions.change_visibility && !dataservice.deleted_at && !dataservice.archived_at"
          class="mb-4"
          type="neutral"
          :icon="dataservice.private ? RiEyeOffLine : RiEyeLine"
          :title="dataservice.private ? $t('API en brouillon') : $t('API publique')"
        >
          {{ dataservice.private ? $t("Seuls vous et les membres de votre organisation pouvez la voir et y contribuer.") : $t("N'importe qui sur Internet peut voir cette API.") }}

          <template #button>
            <BrandedButton
              :loading="pendingAction === 'visibility'"
              :disabled="isBusy"
              @click="switchDataservicePrivate"
            >
              {{ dataservice.private ? $t("Publier l'API") : $t('Passer en brouillon') }}
            </BrandedButton>
          </template>
        </BannerAction>
        <BannerAction
          v-if="dataservice.permissions.restore && dataservice.deleted_at"
          class="mb-4"
          type="warning"
          :title="$t(`Restaurer l'API`)"
        >
          {{ $t("Sans restauration, l'API sera définitivement supprimée dans la nuit.") }}

          <template #button>
            <BrandedButton
              :loading="pendingAction === 'restore'"
              :disabled="isBusy"
              @click="restoreDataservice"
            >
              {{ $t('Restaurer') }}
            </BrandedButton>
          </template>
        </BannerAction>
      </template>
      <template #button="attrs">
        <div class="flex items-center gap-3">
          <p
            v-if="!dataservice.permissions.edit"
            class="text-sm text-gray-medium m-0"
          >
            {{ t('Vous n\'avez pas la permission de modifier cette API.') }}
          </p>
          <BrandedButton
            type="submit"
            v-bind="attrs"
            :loading="pendingAction === 'save'"
            :disabled="isBusy || !dataservice.permissions.edit"
          >
            {{ t("Sauvegarder") }}
          </BrandedButton>
        </div>
      </template>
      <template v-if="!dataservice.deleted_at">
        <div class="mt-4 space-y-4">
          <TransferBanner
            v-if="dataservice.permissions.transfer"
            type="Dataservice"
            :subject="dataservice"
            :label="$t(`Transférer l'API`)"
          />
          <BannerAction
            v-if="dataservice.permissions.archive"
            type="warning"
            :title="dataservice.archived_at ? $t(`Désarchiver l'API`) : $t(`Archiver l'API`)"
          >
            {{ dataservice.archived_at ? $t("Cette API est archivée : elle n'apparaît plus dans les résultats de recherche, mais reste accessible avec un lien direct.") : $t("Archiver retire l'API des résultats de recherche ; elle reste accessible avec un lien direct.") }}

            <template #button>
              <BrandedButton
                :loading="pendingAction === 'archive'"
                :disabled="isBusy"
                @click="archiveDataservice"
              >
                {{ dataservice.archived_at ? $t('Désarchiver') : $t('Archiver') }}
              </BrandedButton>
            </template>
          </BannerAction>
          <BannerAction
            v-if="dataservice.permissions.delete"
            type="danger"
            :title="$t(`Supprimer l'API`)"
          >
            {{ $t("Cette action est définitive.") }}
            <template #button>
              <AdminDeleteModal
                :title="$t('Êtes-vous sûr de vouloir supprimer cette API ?')"
                :delete-url="`/api/1/dataservices/${route.params.id}`"
                :delete-button-label="$t(`Supprimer l'API`)"
                :deletable-object="dataservice"
                object-type="dataservice"
                :object-title="dataservice.title"
                @deleted="onDataserviceDeleted"
              >
                <template #button="{ attrs, listeners }">
                  <BrandedButton
                    :disabled="isBusy"
                    v-bind="attrs"
                    v-on="listeners"
                  >
                    {{ $t('Supprimer') }}
                  </BrandedButton>
                </template>
                <p class="fr-text--bold">
                  {{ $t("Cette action est définitive.") }}
                </p>
              </AdminDeleteModal>
            </template>
          </BannerAction>
        </div>
      </template>
    </DescribeDataservice>
  </LoadingBlock>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, LoadingBlock, SimpleBanner, toast } from '@datagouv/components-next'
import { RiEyeLine, RiEyeOffLine } from '@remixicon/vue'
import type { Dataservice } from '@datagouv/components-next'
import DescribeDataservice from '~/components/Dataservices/DescribeDataservice.vue'
import AdminDeleteModal from '~/components/Admin/AdminDeleteModal.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import SubjectNotifications from '~/components/Notifications/SubjectNotifications.vue'
import type { DataserviceForm } from '~/types/types'

const { t } = useTranslation()
const { $api } = useNuxtApp()

const route = useRoute()
const { pendingAction, isBusy, run } = usePendingAction<'save' | 'visibility' | 'restore' | 'archive' | 'feature'>()

const url = computed(() => `/api/1/dataservices/${route.params.id}`)
const { data: dataservice, status, refresh } = await useAPI<Dataservice>(url, { showErrorPage: true })
const dataserviceForm = ref<DataserviceForm | null>(null)
watchEffect(() => {
  if (!dataservice.value) return
  dataserviceForm.value = dataserviceToForm(dataservice.value)
})

function save() {
  return run('save', async () => {
    if (!dataserviceForm.value || !dataservice.value) throw new Error('No dataservice form')

    if (
      dataserviceForm.value.contact_points
      && dataserviceForm.value.owned?.organization
    ) {
      for (const contactPointKey in dataserviceForm.value.contact_points) {
        if (dataserviceForm.value.contact_points[contactPointKey] && !('id' in dataserviceForm.value.contact_points[contactPointKey])) {
          dataserviceForm.value.contact_points[contactPointKey] = await newContactPoint($api, dataserviceForm.value.owned?.organization, dataserviceForm.value.contact_points[contactPointKey])
        }
      }
    }
    await $api(`/api/1/dataservices/${dataservice.value.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(dataserviceToApi(dataserviceForm.value)),
    })

    toast.success(t('Fiche API mise à jour !'))
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function archiveDataservice() {
  return run('archive', async () => {
    if (!dataserviceForm.value || !dataservice.value) throw new Error('No dataservice form')

    await $api(`/api/1/dataservices/${dataservice.value.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(dataserviceToApi(dataserviceForm.value, { archived_at: dataservice.value.archived_at ? null : new Date().toISOString() })),
    })
    await refresh()
    if (dataservice.value?.archived_at) {
      toast.success(t('API archivée !'))
    }
    else {
      toast.success(t('API désarchivée !'))
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function switchDataservicePrivate() {
  return run('visibility', async () => {
    if (!dataserviceForm.value || !dataservice.value) throw new Error('No dataservice form')

    await $api(`/api/1/dataservices/${dataservice.value.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(dataserviceToApi(dataserviceForm.value, { private: !dataservice.value.private })),
    })
    await refresh()
    if (dataservice.value?.private) {
      toast.success(t('API passée en brouillon !'))
    }
    else {
      toast.success(t('API publiée !'))
    }
  })
}

function restoreDataservice() {
  return run('restore', async () => {
    if (!dataserviceForm.value || !dataservice.value) throw new Error('No dataservice form')
    await $api(`/api/1/dataservices/${dataservice.value.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(dataserviceToApi(dataserviceForm.value, { deleted_at: null })),
    })
    await refresh()
    toast.success(t('API restaurée !'))
  })
}

function onDataserviceDeleted() {
  refresh()
  toast.success(t('API supprimée !'))
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

function feature() {
  return run('feature', async () => {
    if (!dataservice.value) return
    const method = dataservice.value.featured ? 'DELETE' : 'POST'
    try {
      await $api(`/api/1/dataservices/${route.params.id}/featured`, {
        method,
      })
      await refresh()
      if (method === 'DELETE') {
        toast.success(t('API retirée de la mise en avant !'))
      }
      else {
        toast.success(t('API mise en avant !'))
      }
    }
    catch {
      toast.error(t('Impossible de mettre en avant cette API'))
    }
  })
}
</script>
