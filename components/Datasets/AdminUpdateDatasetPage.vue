<template>
  <LoadingBlock
    v-slot="{ data: dataset }"
    :status
    :data="dataset"
  >
    <DescribeDataset
      v-if="datasetForm"
      v-model="datasetForm"
      type="update"
      :badges="pendingBadges ?? dataset.badges"
      :submit-label="t('Sauvegarder')"
      :featured="dataset.featured"
      :can-edit="dataset.permissions.edit"
      :read-only-message="t('Vous n\'avez pas la permission de modifier ce jeu de données.')"
      :busy="isBusy"
      :saving="pendingAction === 'save'"
      @feature="feature"
      @update:badges="pendingBadges = $event"
      @submit="save"
    >
      <template #aside>
        <!-- Read again once saved: editing by hand makes a member follow it. -->
        <SubjectNotifications
          :key="dataset.last_modified"
          :scope="{ class: 'Dataset', id: dataset.id }"
        />
      </template>
      <template #top>
        <PendingReportsBanner
          class="mb-4"
          :subject="{ class: 'Dataset', value: dataset }"
        />
        <SimpleBanner
          v-if="!dataset.permissions.edit"
          class="mb-4"
          type="neutral"
        >
          <template v-if="dataset.organization">
            {{ $t('Vous êtes en lecture seule.') }} {{ $t("Demandez à un administrateur de l'organisation {org} de vous donner accès à ce jeu de données.", { org: dataset.organization.name }) }}
          </template>
          <template v-else>
            {{ $t("Vous n'avez pas la permission de modifier ce jeu de données.") }}
          </template>
        </SimpleBanner>
        <BannerAction
          v-if="dataset.permissions.edit && !dataset.deleted && !dataset.archived && !isDatasetLockedByDoi(dataset)"
          class="mb-4"
          type="neutral"
          :icon="dataset.private ? RiEyeOffLine : RiEyeLine"
          :title="dataset.private ? $t('Jeu de données en brouillon') : $t('Jeu de données public')"
        >
          {{ dataset.private ? $t("Seuls vous et les membres de votre organisation pouvez le voir et y contribuer.") : $t("N'importe qui sur Internet peut voir ce jeu de données.") }}

          <template #button>
            <BrandedButton
              :loading="pendingAction === 'visibility'"
              :disabled="isBusy"
              @click="switchDatasetPrivate"
            >
              {{ dataset.private ? $t('Publier le jeu de données') : $t('Passer en brouillon') }}
            </BrandedButton>
          </template>
        </BannerAction>
        <!-- Locked by a DOI: the state only, the DOI banner says why it cannot change -->
        <SimpleBanner
          v-else-if="dataset.permissions.edit && !dataset.deleted && !dataset.archived"
          class="mb-4"
          type="neutral"
          :icon="RiEyeLine"
        >
          {{ $t("Ce jeu de données est public : n'importe qui sur Internet peut le voir.") }}
        </SimpleBanner>
        <BannerAction
          v-if="dataset.permissions.edit && dataset.deleted"
          class="mb-4"
          type="warning"
          :title="$t('Restaurer le jeu de données')"
        >
          {{ $t("Sans restauration, le jeu de données sera définitivement supprimé dans la nuit.") }}

          <template #button>
            <BrandedButton
              :loading="pendingAction === 'restore'"
              :disabled="isBusy"
              @click="restoreDataset"
            >
              {{ $t('Restaurer') }}
            </BrandedButton>
          </template>
        </BannerAction>
      </template>
      <template v-if="dataset.permissions.edit">
        <div class="mt-4 space-y-4">
          <TransferBanner
            type="Dataset"
            :subject="dataset"
            :label="$t('Transférer le jeu de données')"
          />
          <BannerAction
            v-if="getDatasetDoi(dataset)"
            type="neutral"
            :icon="RiFingerprintLine"
          >
            <template #title>
              {{ $t('DOI du jeu de données :') }}
              <a
                :href="`https://doi.org/${getDatasetDoi(dataset)}`"
                class="link"
              >
                {{ getDatasetDoi(dataset) }}
              </a>
              <Badge
                v-if="!dataset.doi"
                size="xs"
                tone="neutral"
                class="ml-1"
              >
                {{ $t('Moissonné') }}
              </Badge>
            </template>
            <template v-if="isDatasetLockedByDoi(dataset)">
              {{ $t("Un jeu de données porteur d'un DOI ne peut plus être supprimé ni repassé en brouillon, seulement archivé.") }}
            </template>
            <template v-else>
              {{ $t("Ce DOI est déclaré par la source du moissonnage, qui en reste gestionnaire.") }}
            </template>

            <template #button>
              <BrandedButton
                @click="copyDoi(getDatasetDoi(dataset)!)"
              >
                {{ doiCopied ? $t('DOI copié !') : $t('Copier le DOI') }}
              </BrandedButton>
            </template>
          </BannerAction>
          <BannerAction
            v-if="!getDatasetDoi(dataset) && isMeAdmin()"
            type="neutral"
            :icon="RiFingerprintLine"
            :title="$t('Créer un DOI')"
            :disabled="!!doiBlockedReason(dataset)"
          >
            {{ doiBlockedReason(dataset) ?? $t("Un DOI est définitif : une fois créé, le jeu de données ne pourra plus être supprimé, seulement archivé.") }}

            <template #button>
              <ModalWithButton :title="$t('Êtes-vous sûr de vouloir créer un DOI pour ce jeu de données ?')">
                <template #button="{ attrs, listeners }">
                  <BrandedButton
                    :disabled="isBusy"
                    v-bind="attrs"
                    v-on="listeners"
                  >
                    {{ $t('Créer un DOI') }}
                  </BrandedButton>
                </template>
                <p class="m-0">
                  {{ $t("Un DOI est définitif : une fois créé, le jeu de données ne pourra plus être supprimé, seulement archivé.") }}
                </p>
                <template #footer="{ close }">
                  <div class="flex-1 flex justify-end space-x-4">
                    <BrandedButton
                      color="secondary"
                      :disabled="isBusy"
                      @click="close"
                    >
                      {{ $t('Annuler') }}
                    </BrandedButton>
                    <BrandedButton
                      color="primary"
                      :loading="pendingAction === 'doi'"
                      :disabled="isBusy"
                      @click="mintDoi(close)"
                    >
                      {{ $t('Créer le DOI') }}
                    </BrandedButton>
                  </div>
                </template>
              </ModalWithButton>
            </template>
          </BannerAction>
          <BannerAction
            type="warning"
            :title="dataset.archived ? $t('Désarchiver le jeu de données') : $t('Archiver le jeu de données')"
          >
            {{ dataset.archived ? $t("Ce jeu de données est archivé : il n'apparaît plus dans les résultats de recherche, mais reste accessible avec un lien direct.") : $t("Archiver retire le jeu de données des résultats de recherche ; il reste accessible avec un lien direct.") }}

            <template #button>
              <BrandedButton
                :loading="pendingAction === 'archive'"
                :disabled="isBusy"
                @click="archiveDataset"
              >
                {{ dataset.archived ? $t('Désarchiver') : $t('Archiver') }}
              </BrandedButton>
            </template>
          </BannerAction>
          <BannerAction
            v-if="!dataset.deleted && !isDatasetLockedByDoi(dataset)"
            type="danger"
            :title="$t('Supprimer le jeu de données')"
          >
            {{ $t("Cette action est définitive.") }}

            <template #button>
              <AdminDeleteModal
                :title="$t('Êtes-vous sûr de vouloir supprimer ce jeu de données ?')"
                :delete-url="`/api/1/datasets/${route.params.id}`"
                :delete-button-label="$t('Supprimer le jeu de données')"
                :deletable-object="dataset"
                object-type="dataset"
                :object-title="dataset.title"
                @deleted="onDatasetDeleted"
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
    </DescribeDataset>
  </LoadingBlock>
</template>

<script setup lang="ts">
// Badge is both the component and the udata badge type
import { Badge, BannerAction, BrandedButton, LoadingBlock, SimpleBanner, toast } from '@datagouv/components-next'
import { RiEyeLine, RiEyeOffLine, RiFingerprintLine } from '@remixicon/vue'
import type { DatasetV2WithFullObject } from '@datagouv/components-next'
import DescribeDataset from '~/components/Datasets/DescribeDataset.vue'
import AdminDeleteModal from '~/components/Admin/AdminDeleteModal.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import ModalWithButton from '~/components/Modal/ModalWithButton.vue'
import SubjectNotifications from '~/components/Notifications/SubjectNotifications.vue'
import { updateBadges } from '~/api/badges'
import type { DatasetForm } from '~/types/types'

const { t } = useTranslation()
const { $api } = useNuxtApp()

const route = useRoute()
const { pendingAction, isBusy, run } = usePendingAction<'save' | 'visibility' | 'restore' | 'archive' | 'feature' | 'doi'>()

const url = computed(() => `/api/2/datasets/${route.params.id}/`)
const { data: dataset, status, refresh } = await useAPI<DatasetV2WithFullObject>(url, {
  headers: {
    'X-Get-Datasets-Full-Objects': 'True',
  },
  showErrorPage: true,
})

// Built once, then rebuilt from the server after a save only: the other actions refresh
// `dataset` too, and must not wipe what is being typed.
const datasetForm = ref<DatasetForm | null>(dataset.value ? datasetToForm(dataset.value) : null)
// `null` until the selection changes: a save then leaves alone the badges another admin set meanwhile
const pendingBadges = ref<Array<Badge> | null>(null)

const doiBlockedReason = useDoiBlockedReason()

const doiCopied = ref(false)
async function copyDoi(doi: string) {
  try {
    await navigator.clipboard.writeText(doi)
    doiCopied.value = true
    setTimeout(() => doiCopied.value = false, 2000)
  }
  catch {
    toast.error(t('Impossible de copier dans le presse-papier'))
  }
}

function mintDoi(close: () => void) {
  return run('doi', async () => {
    await $api(`/api/1/datasets/${route.params.id}/doi`, { method: 'POST' })
    close()
    await refresh()
    toast.success(t('DOI créé !'))
  })
}

function save() {
  return run('save', async () => {
    if (!datasetForm.value) throw new Error('No dataset form')

    if (
      datasetForm.value.contact_points
      && datasetForm.value.owned?.organization
    ) {
      for (const contactPointKey in datasetForm.value.contact_points) {
        if (datasetForm.value.contact_points[contactPointKey] && !('id' in datasetForm.value.contact_points[contactPointKey])) {
          datasetForm.value.contact_points[contactPointKey] = await newContactPoint($api, datasetForm.value.owned?.organization, datasetForm.value.contact_points[contactPointKey])
        }
      }
    }

    if (pendingBadges.value && dataset.value) {
      await updateBadges(dataset.value, pendingBadges.value, 'datasets')
    }

    await $api(`/api/1/datasets/${dataset.value?.id}/`, {
      method: 'PUT',
      body: JSON.stringify(datasetToApi(datasetForm.value)),
    })

    await refresh()
    if (dataset.value) datasetForm.value = datasetToForm(dataset.value)
    pendingBadges.value = null
    toast.success(t('Jeu de données mis à jour !'))
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function onDatasetDeleted() {
  refresh()
  toast.success(t('Jeu de données supprimé !'))
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

function switchDatasetPrivate() {
  return run('visibility', async () => {
    if (!dataset.value) return

    await $api(`/api/1/datasets/${dataset.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ private: !dataset.value.private }),
    })
    await refresh()
    if (dataset.value?.private) {
      toast.success(t('Jeu de données passé en brouillon !'))
    }
    else {
      toast.success(t('Jeu de données publié !'))
    }
  })
}

function restoreDataset() {
  return run('restore', async () => {
    if (!dataset.value) return

    await $api(`/api/1/datasets/${dataset.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ deleted: null }),
    })
    await refresh()
    toast.success(t('Jeu de données restauré !'))
  })
}

function archiveDataset() {
  return run('archive', async () => {
    if (!dataset.value) return

    await $api(`/api/1/datasets/${dataset.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ archived: dataset.value.archived ? null : new Date().toISOString() }),
    })
    await refresh()
    if (dataset.value?.archived) {
      toast.success(t('Jeu de données archivé !'))
    }
    else {
      toast.success(t('Jeu de données désarchivé !'))
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function feature() {
  return run('feature', async () => {
    const method = dataset.value?.featured ? 'DELETE' : 'POST'
    try {
      await $api(`/api/1/datasets/${route.params.id}/featured`, {
        method,
      })
      await refresh()
      if (method === 'DELETE') {
        toast.success(t('Jeu de données retiré de la mise en avant !'))
      }
      else {
        toast.success(t('Jeu de données mis en avant !'))
      }
    }
    catch {
      toast.error(t('Impossible de mettre en avant ce jeu de données'))
    }
  })
}
</script>
