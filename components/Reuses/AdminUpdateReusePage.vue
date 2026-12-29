<template>
  <LoadingBlock
    v-slot="{ data: reuse }"
    :status
    :data="reuse"
  >
    <DescribeReuse
      v-if="reuseForm"
      v-model="reuseForm"
      type="update"
      :featured="reuse.featured"
      :can-edit="reuse.permissions.edit"
      :busy="isBusy"
      @feature="feature"
      @submit="save"
    >
      <template #aside>
        <!-- Read again once saved: editing by hand makes a member follow it. -->
        <SubjectNotifications
          :key="reuse.last_modified"
          :scope="{ class: 'Reuse', id: reuse.id }"
        />
      </template>
      <template #top>
        <PendingReportsBanner
          class="mb-4"
          :subject="{ class: 'Reuse', value: reuse }"
        />
        <SimpleBanner
          v-if="!reuse.permissions.edit"
          class="mb-4"
          type="neutral"
        >
          <template v-if="reuse.organization">
            {{ $t('Vous êtes en lecture seule.') }} {{ $t("Demandez à un administrateur de l'organisation {org} de vous donner accès à cette réutilisation.", { org: reuse.organization.name }) }}
          </template>
          <template v-else>
            {{ $t("Vous n'avez pas la permission de modifier cette réutilisation.") }}
          </template>
        </SimpleBanner>
        <BannerAction
          v-if="reuse.permissions.edit && !reuse.deleted && !reuse.archived"
          class="mb-4"
          type="neutral"
          :icon="reuse.private ? RiEyeOffLine : RiEyeLine"
          :title="reuse.private ? $t('Réutilisation en brouillon') : $t('Réutilisation publique')"
        >
          {{ reuse.private ? $t("Seuls vous et les membres de votre organisation pouvez la voir et y contribuer.") : $t("N'importe qui sur Internet peut voir cette réutilisation.") }}

          <template #button>
            <BrandedButton
              :loading="pendingAction === 'visibility'"
              :disabled="isBusy"
              @click="switchReusePrivate"
            >
              {{ reuse.private ? $t('Publier la réutilisation') : $t('Passer en brouillon') }}
            </BrandedButton>
          </template>
        </BannerAction>
        <BannerAction
          v-if="reuse.permissions.edit && reuse.deleted"
          class="mb-4"
          type="warning"
          :title="$t('Restaurer la réutilisation')"
        >
          {{ $t("Sans restauration, la réutilisation sera définitivement supprimée dans la nuit.") }}

          <template #button>
            <BrandedButton
              :loading="pendingAction === 'restore'"
              :disabled="isBusy"
              @click="restoreReuse"
            >
              {{ $t('Restaurer') }}
            </BrandedButton>
          </template>
        </BannerAction>
      </template>
      <template #button>
        <div class="flex items-center gap-3">
          <p
            v-if="!reuse.permissions.edit"
            class="text-sm text-gray-medium m-0"
          >
            {{ t('Vous n\'avez pas la permission de modifier cette réutilisation.') }}
          </p>
          <BrandedButton
            type="submit"
            color="primary"
            :loading="pendingAction === 'save'"
            :disabled="isBusy || !reuse.permissions.edit"
          >
            {{ t("Sauvegarder") }}
          </BrandedButton>
        </div>
      </template>
      <template v-if="reuse.permissions.edit">
        <div class="mt-4 space-y-4">
          <TransferBanner
            type="Reuse"
            :subject="reuse"
            :label="$t('Transférer la réutilisation')"
          />
          <BannerAction
            type="warning"
            :title="reuse.archived ? $t('Désarchiver la réutilisation') : $t('Archiver la réutilisation')"
          >
            {{ reuse.archived ? $t("Cette réutilisation est archivée : elle n'apparaît plus dans les résultats de recherche, mais reste accessible avec un lien direct.") : $t("Archiver retire la réutilisation des résultats de recherche ; elle reste accessible avec un lien direct.") }}

            <template #button>
              <BrandedButton
                :loading="pendingAction === 'archive'"
                :disabled="isBusy"
                @click="archiveReuse"
              >
                {{ reuse.archived ? $t('Désarchiver') : $t('Archiver') }}
              </BrandedButton>
            </template>
          </BannerAction>
          <BannerAction
            v-if="!reuse.deleted"
            type="danger"
            :title="$t('Supprimer la réutilisation')"
          >
            {{ $t("Cette action est définitive.") }}
            <template #button>
              <AdminDeleteModal
                :title="$t('Êtes-vous sûr de vouloir supprimer cette réutilisation ?')"
                :delete-url="`/api/1/reuses/${route.params.id}`"
                :delete-button-label="$t('Supprimer la réutilisation')"
                :deletable-object="reuse"
                object-type="reuse"
                :object-title="reuse.title"
                @deleted="onReuseDeleted"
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
    </DescribeReuse>
  </LoadingBlock>
</template>

<script setup lang="ts">
import { BannerAction, BrandedButton, LoadingBlock, SimpleBanner, toast } from '@datagouv/components-next'
import { RiEyeLine, RiEyeOffLine } from '@remixicon/vue'
import type { Reuse, ReuseTopic, ReuseType } from '@datagouv/components-next'
import DescribeReuse from '~/components/Reuses/DescribeReuse.vue'
import AdminDeleteModal from '~/components/Admin/AdminDeleteModal.vue'
import PendingReportsBanner from '~/components/Spam/PendingReportsBanner.vue'
import SubjectNotifications from '~/components/Notifications/SubjectNotifications.vue'
import type { ReuseForm } from '~/types/types'

const { t } = useTranslation()
const { $api, $fileApi } = useNuxtApp()

const route = useRoute()
const { pendingAction, isBusy, run } = usePendingAction<'save' | 'visibility' | 'restore' | 'archive' | 'feature'>()

const url = computed(() => `/api/1/reuses/${route.params.id}`)
const { data: reuse, status, refresh } = await useAPI<Reuse>(url, { showErrorPage: true })

// Not lazy: the form is built once and needs the labels of both lists. In parallel, to wait
// for one round trip only.
const [{ data: types }, { data: topics }] = await Promise.all([
  useAPI<Array<ReuseType>>('/api/1/reuses/types/'),
  useAPI<Array<ReuseTopic>>('/api/1/reuses/topics/'),
])

// Built once, then rebuilt from the server after a save only: the other actions refresh
// `reuse` too, and must not wipe what is being typed.
const reuseForm = ref<ReuseForm | null>(reuse.value ? reuseToForm(reuse.value, types.value || [], topics.value || []) : null)

function save() {
  return run('save', async () => {
    if (!reuseForm.value) throw new Error('No reuse form')
    if (!reuse.value) return

    reuse.value = await $api<Reuse>(`/api/1/reuses/${reuse.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify(reuseToApi(reuseForm.value)),
    })

    if (reuseForm.value.image && typeof reuseForm.value.image !== 'string') {
      const formData = new FormData()
      formData.set('file', reuseForm.value.image)
      await $fileApi(`/api/1/reuses/${reuse.value.id}/image`, {
        method: 'POST',
        body: formData,
      })
      await refresh()
    }

    if (reuse.value) reuseForm.value = reuseToForm(reuse.value, types.value || [], topics.value || [])
    toast.success(t('Réutilisation mise à jour !'))
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function onReuseDeleted() {
  refresh()
  toast.success(t('Réutilisation supprimée !'))
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

function archiveReuse() {
  return run('archive', async () => {
    if (!reuse.value) return

    await $api(`/api/1/reuses/${reuse.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ archived: reuse.value.archived ? null : (new Date()).toISOString() }),
    })

    await refresh()
    if (reuse.value?.archived) {
      toast.success(t('Réutilisation archivée !'))
    }
    else {
      toast.success(t('Réutilisation désarchivée !'))
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function switchReusePrivate() {
  return run('visibility', async () => {
    if (!reuse.value) return

    await $api(`/api/1/reuses/${reuse.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ private: !reuse.value.private }),
    })

    await refresh()
    if (reuse.value?.private) {
      toast.success(t('Réutilisation passée en brouillon !'))
    }
    else {
      toast.success(t('Réutilisation publiée !'))
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function restoreReuse() {
  return run('restore', async () => {
    if (!reuse.value) return

    await $api(`/api/1/reuses/${reuse.value.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ deleted: null }),
    })

    await refresh()
    toast.success(t('Réutilisation restaurée !'))
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  })
}

function feature() {
  return run('feature', async () => {
    if (!reuse.value) return
    const method = reuse.value.featured ? 'DELETE' : 'POST'
    try {
      await $api(`/api/1/reuses/${route.params.id}/featured`, {
        method,
      })
      await refresh()
      if (method === 'DELETE') {
        toast.success(t('Réutilisation retirée de la mise en avant !'))
      }
      else {
        toast.success(t('Réutilisation mise en avant !'))
      }
    }
    catch {
      toast.error(t('Impossible de mettre en avant cette réutilisation'))
    }
  })
}
</script>
